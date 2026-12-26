package com.aitutor.backend.services.speaking;

import com.aitutor.backend.dto.speaking.AudioTranscriptionDto;
import com.aitutor.backend.dto.speaking.SpeakingReviewFormDto;
import com.aitutor.backend.dto.speaking.SpeakingReviewSaveRequest;
import com.aitutor.backend.dto.speaking.WorkReviewDto;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.WorkReview;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.WorkReviewRepository;
import com.aitutor.backend.services.audio.WorkRecordingService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.Optional;

/**
 * Ручная проверка учителем устной работы (Этап 1 устной части ЕГЭ): расшифровка ответа,
 * баллы, ошибки и комментарий. Баллы выставляет учитель (scoring_model = manual), авто-подсчёта
 * нет — максимум берётся из exam_mechanics.scoring.maxScore. Сохранение проверки переводит
 * работу из «На проверке» (PENDING_REVIEW) в «Выполнено» (COMPLETED); правка сохранённой
 * проверки разрешена. Источник баллов для отчётов — reviewOf (см. SpeakingReviewService).
 * Запись ответа ученика и её автоматическая расшифровка (черновик для поля «Расшифровка ответа»)
 * приходят из WorkRecordingService.
 */
@Service
@RequiredArgsConstructor
public class SpeakingReviewService {

    private final StudentWorkRepository studentWorkRepository;
    private final WorkReviewRepository workReviewRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final WorkRecordingService workRecordingService;

    /**
     * Данные формы проверки: задание (название/инструкция/материал), вопросы «Диалог-расспроса»,
     * максимум балла, запись ответа ученика с расшифровкой и сохранённая проверка (если уже есть —
     * правка допустима).
     */
    @Transactional(readOnly = true)
    public SpeakingReviewFormDto getReviewForm(Long teacherId, Long workId) {
        StudentWork work = loadOwnedSpeakingWork(teacherId, workId);
        Task task = work.getTask();
        WorkRecordingService.WorkRecordingView recording = workRecordingService.viewOf(work);
        return SpeakingReviewFormDto.builder()
                .workId(work.getId())
                .taskId(task.getId())
                .taskPublicId(task.getPublicId())
                .taskName(task.getName())
                .taskInstruction(task.getInstruction())
                .mechanic(task.getMechanic())
                .context(task.getContext())
                .questions(task.getItems().stream().map(TaskItem::getPrompt).toList())
                .maxScore(maxScore(task.getExamMechanic()))
                .criteria(criteria(task.getExamMechanic()))
                .review(workReviewRepository.findByStudentWorkId(work.getId()).map(this::toDto).orElse(null))
                .studentName(displayName(work.getStudent()))
                .recording(recording.recording())
                .recordingPurged(recording.purged())
                .transcription(recording.transcription())
                .build();
    }

    /** Ручной повтор автоматической расшифровки записи (после исчерпания попыток); права те же, что у проверки. */
    @Transactional
    public AudioTranscriptionDto retryTranscription(Long teacherId, Long workId) {
        StudentWork work = loadOwnedSpeakingWork(teacherId, workId);
        return workRecordingService.retryTranscription(work);
    }

    /**
     * Сохранение проверки: апсерт по уникальному student_work_id. Расшифровка обязательна,
     * балл — целое 0..maxScore механики. PENDING_REVIEW → COMPLETED (решение пользователя);
     * для COMPLETED правка проверки не меняет статус.
     */
    @Transactional
    public WorkReviewDto saveReview(Long teacherId, Long workId, SpeakingReviewSaveRequest request) {
        StudentWork work = loadOwnedSpeakingWork(teacherId, workId);

        if (work.getStatus() != TaskAssignmentStatus.PENDING_REVIEW
                && work.getStatus() != TaskAssignmentStatus.COMPLETED) {
            throw new ConflictException("Проверить можно работу, сданную на проверку. Текущий статус: "
                    + work.getStatus());
        }

        Integer maxScore = maxScore(work.getTask().getExamMechanic());
        if (maxScore == null) {
            throw new ConflictException("У экзамен-механики задания не задан максимальный балл — проверка недоступна");
        }
        if (request.getScore() > maxScore) {
            throw new InvalidRequestException(
                    "Баллы не могут быть больше максимума задания (" + maxScore + ")");
        }

        User reviewer = userRepository.findActiveById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Учитель не найден: id=" + teacherId));

        WorkReview review = workReviewRepository.findByStudentWorkId(workId)
                .orElseGet(() -> WorkReview.builder().studentWork(work).build());
        review.setTranscriptHtml(request.getTranscriptHtml());
        review.setScore(request.getScore());
        review.setErrorsHtml(orNull(request.getErrorsHtml()));
        review.setCommentHtml(orNull(request.getCommentHtml()));
        review.setReviewedBy(reviewer);
        workReviewRepository.save(review);

        if (work.getStatus() == TaskAssignmentStatus.PENDING_REVIEW) {
            work.setStatus(TaskAssignmentStatus.COMPLETED);
            work.setCompletedAt(Instant.now());
            studentWorkRepository.save(work);
        }

        return toDto(review);
    }

    /** Проверка работы для отчётов (не более одной на работу). */
    @Transactional(readOnly = true)
    public Optional<WorkReview> findReview(Long workId) {
        return workReviewRepository.findByStudentWorkId(workId);
    }

    /** DTO для вложения в отчёт (WorkReportDetailDto.speakingReview). */
    public WorkReviewDto toDto(WorkReview review) {
        return WorkReviewDto.builder()
                .transcriptHtml(review.getTranscriptHtml())
                .score(review.getScore())
                .errorsHtml(review.getErrorsHtml())
                .commentHtml(review.getCommentHtml())
                .reviewedByName(displayName(review.getReviewedBy()))
                .updatedAt(review.getUpdatedAt())
                .build();
    }

    /**
     * Максимум балла из scoring экзамен-механики; null — механики нет или maxScore не задан
     * (толерантно: для отчётов отсутствие максимума не должно ломать ответ).
     */
    public Integer maxScore(ExamMechanic mechanic) {
        if (mechanic == null || mechanic.getScoring() == null || mechanic.getScoring().isBlank()) {
            return null;
        }
        try {
            JsonNode scoring = objectMapper.readTree(mechanic.getScoring());
            int maxScore = scoring.path("maxScore").asInt(0);
            return maxScore > 0 ? maxScore : null;
        } catch (Exception e) {
            return null;
        }
    }

    /** Критерии оценки механики (HTML из rich-редактора); null — механики нет или критериев нет. */
    public String criteria(ExamMechanic mechanic) {
        if (mechanic == null) {
            return null;
        }
        String criteria = mechanic.getCriteria();
        return criteria != null && !criteria.isBlank() ? criteria : null;
    }

    // ---------- helpers ----------

    private StudentWork loadOwnedSpeakingWork(Long teacherId, Long workId) {
        StudentWork work = studentWorkRepository.findByIdAndDeletedAtIsNull(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Назначение не найдено: id=" + workId));
        assertTeacherOwnsStudent(teacherId, work.getStudent().getId());
        if (!work.getTask().getMechanic().isManualReview()) {
            throw new InvalidRequestException("Проверка доступна только устным заданиям");
        }
        return work;
    }

    /** Ученик жёстко привязан к одному учителю (student_profiles.teacher_id) — чужой ученик даёт 403. */
    private void assertTeacherOwnsStudent(Long teacherId, Long studentId) {
        boolean owns = studentProfileRepository.findByTeacherId(teacherId).stream()
                .anyMatch(p -> p.getUser().getId().equals(studentId));
        if (!owns) {
            throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
        }
    }

    /** Необязательные rich-text поля: пустой HTML («<p></p>», пробелы) не сохраняем — только null. */
    private static String orNull(String html) {
        return isBlankHtml(html) ? null : html;
    }

    /** Расшифровка считается пустой, если вне тегов нет ни одного символа. */
    static boolean isBlankHtml(String html) {
        if (html == null) {
            return true;
        }
        return html.replaceAll("<[^>]*>", " ").strip().isEmpty();
    }

    private String displayName(User user) {
        String full = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return full.isEmpty() ? user.getUserName() : full;
    }
}
