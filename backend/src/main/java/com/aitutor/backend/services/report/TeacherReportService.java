package com.aitutor.backend.services.report;

import com.aitutor.backend.dto.report.WorkItemAnswerDto;
import com.aitutor.backend.dto.report.WorkReportDetailDto;
import com.aitutor.backend.dto.speaking.WorkReviewDto;
import com.aitutor.backend.dto.student.StudentWorkResponse;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.entities.Topic;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.WorkReview;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.services.audio.WorkRecordingService;
import com.aitutor.backend.services.speaking.SpeakingReviewService;
import com.aitutor.backend.services.student.StudentWorkService;
import com.aitutor.backend.services.task.TaskItemAnswers;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Отчёты учителя (только чтение, без оценок):
 * уровень 1 — сводка по всем своим ученикам (только активные назначения);
 * уровень 2 — лента работ конкретного ученика со всеми статусами и фильтром по дате завершения;
 * уровень 3 — детали ВЫПОЛНЕННОЙ работы: текст задания с эталонами + финальные ответы ученика.
 * Права: жёсткая привязка ученик ↔ один учитель, проверяем через student_profiles.teacher_id.
 */
@Service
@RequiredArgsConstructor
public class TeacherReportService {

    private final StudentWorkRepository studentWorkRepository;
    private final StudentWorkItemProgressRepository progressRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentWorkService studentWorkService;
    private final TaskItemAnswers taskItemAnswers;
    private final SpeakingReviewService speakingReviewService;
    private final ExamScoreCalculator examScoreCalculator;
    private final WorkRecordingService workRecordingService;

    /**
     * Пагинированный список назначений ученика (вкладка «Отчёты»).
     * По смыслу повторяет «Мои задания» ученика: фронт уже формирует нужные параметры дат под
     * выбранный чип (дедлайн для «Скоро дедлайн», completedAt для «Выполнено» и т.д.), поэтому
     * все параметры прокидываются в getMyWorkPage без дополнительной фильтрации по статусу.
     * Права — через привязку ученика к учителю.
     */
    @Transactional(readOnly = true)
    public Page<StudentWorkResponse> getStudentWorks(Long teacherId, Long studentId, int page, int size,
                                                     String sortBy, String sortDirection,
                                                     TaskAssignmentStatus status,
                                                     ExecutionVariant executionVariant,
                                                     Instant deadlineFrom, Instant deadlineTo,
                                                     Instant deadlineExcludeFrom, Instant createdAtFrom,
                                                     Instant completedAtFrom, Instant completedAtTo) {
        assertTeacherOwnsStudent(teacherId, studentId);

        return studentWorkService.getMyWorkPage(studentId, page, size, sortBy, sortDirection, status,
                executionVariant, deadlineFrom, deadlineTo, deadlineExcludeFrom, createdAtFrom,
                completedAtFrom, completedAtTo, null);
    }

    /**
     * Уровень 3: детали выполненной работы. Смотреть прогресс можно только по COMPLETED —
     * на любую другую работу 409 (по решению заказчика).
     */
    @Transactional(readOnly = true)
    public WorkReportDetailDto getWorkDetails(Long teacherId, Long studentId, Long workId) {
        assertTeacherOwnsStudent(teacherId, studentId);
        StudentWork work = studentWorkRepository.findByIdAndDeletedAtIsNull(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Назначение не найдено: id=" + workId));
        if (!work.getStudent().getId().equals(studentId)) {
            // Работа принадлежит другому ученику — не раскрываем чужие данные.
            throw new ResourceNotFoundException("Работа не найдена у этого ученика: id=" + workId);
        }
        if (work.getStatus() != TaskAssignmentStatus.COMPLETED) {
            throw new ConflictException("Детали доступны только для выполненных работ. Текущий статус: "
                    + work.getStatus());
        }

        Task task = work.getTask();
        List<StudentWorkItemProgress> progresses = progressRepository.findByWorkIdWithItem(workId);

        // Разбор по позициям — из пунктов задания (а не из строк прогресса): полная нумерация
        // 1..N гарантирована даже для «лишних» утверждений, у которых строки прогресса могло
        // не быть (старые сдачи). Прогресс подмешивается по карте; для matching у «лишних»
        // correctAnswer = null — фронт помечает их бейджем «Лишнее».
        Map<Long, StudentWorkItemProgress> progressByItemId = progresses.stream()
                .collect(Collectors.toMap(p -> p.getTaskItem().getId(), Function.identity()));
        List<WorkItemAnswerDto> items = task.getItems().stream()
                .sorted(Comparator.comparing(TaskItem::getPosition,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(item -> toItemAnswer(progressByItemId.get(item.getId()), item))
                .toList();

        // Ошибки считаются по единицам прогресса: для matching — пары («лишние» мимо),
        // для остальных — все пункты.
        List<StudentWorkItemProgress> counted = progresses.stream()
                .filter(p -> taskItemAnswers.countsTowardsProgress(p.getTaskItem()))
                .toList();
        int errors = (int) counted.stream()
                .filter(p -> !isAnswerCorrect(p.getTaskItem(), p.getStudentAnswer()))
                .count();

        // Подсчет баллов: экзамены — по модели scoring механики; устные — баллы из проверки
        // учителя (work_reviews, scoring_model = manual), авто-подсчёта для них нет.
        Integer score = null;
        Integer maxScore = null;
        WorkReviewDto speakingReview = null;
        if (task.getMechanic().isManualReview()) {
            java.util.Optional<WorkReview> review = speakingReviewService.findReview(workId);
            if (review.isPresent()) {
                speakingReview = speakingReviewService.toDto(review.get());
                score = review.get().getScore();
                maxScore = speakingReviewService.maxScore(task.getExamMechanic());
            }
        } else if (task.getExamType() != ExamType.NONE && task.getExamMechanic() != null) {
            int correctAnswers = taskItemAnswers.countCorrectAnswers(progresses);
            int itemsTotal = task.getItems().size();
            ExamScoreCalculator.ExamScore examScore = examScoreCalculator.calculate(
                    task.getExamMechanic(), correctAnswers, itemsTotal);
            score = examScore.score();
            maxScore = examScore.maxScore();
        }
        List<String> speakingQuestions = task.getMechanic().isManualReview()
                ? task.getItems().stream().map(TaskItem::getPrompt).toList()
                : null;
        // Запись устного ответа и отметка её удаления очисткой; для остальных работ — null/false.
        WorkRecordingService.WorkRecordingView recording = workRecordingService.viewOf(work);

        return WorkReportDetailDto.builder()
                .workId(work.getId())
                .studentId(work.getStudent().getId())
                .studentName(displayName(work.getStudent()))
                .taskId(task.getId())
                .taskPublicId(task.getPublicId())
                .taskName(task.getName())
                .taskInstruction(task.getInstruction())
                .topics(topicNames(task.getTopics()))
                .taskTypes(taskTypeNames(task.getTaskTypes()))
                .isMixed(task.getIsMixed())
                .mechanic(task.getMechanic())
                .context(task.getContext())
                .startedAt(work.getStartedAt())
                .completedAt(work.getCompletedAt())
                .durationSeconds(durationSeconds(work))
                .errorsCount(errors)
                .score(score)
                .maxScore(maxScore)
                .items(items)
                // Комментарий ИИ: поле в DTO есть, значение всегда null до подключения AI-сервиса.
                .aiComment(null)
                .speakingReview(speakingReview)
                .speakingQuestions(speakingQuestions)
                .recording(recording.recording())
                .recordingPurged(recording.purged())
                .examMechanicName(task.getExamMechanic() == null ? null : task.getExamMechanic().getName())
                .examMechanicCriteria(speakingReviewService.criteria(task.getExamMechanic()))
                .build();
    }

    // ---------- helpers ----------

    private WorkItemAnswerDto toItemAnswer(StudentWorkItemProgress progress, TaskItem item) {
        // progress == null — пункт без строки прогресса (например, «лишнее» утверждение
        // matching из старой сдачи): без ответа, попыток и подсказок.
        String correct = taskItemAnswers.expectedAnswer(item);
        String answer = progress == null ? null : progress.getStudentAnswer();
        boolean isCorrect;
        TaskMechanic mechanic = item.getTask().getMechanic();

        // Для MATCHING форматируем ответы как пары «цифра+буква» (например, "1A").
        if (mechanic == TaskMechanic.MATCHING) {
            String pairAnswer = taskItemAnswers.formatMatchingPair(item.getPosition(), answer);
            String pairCorrect = taskItemAnswers.formatMatchingPair(item.getPosition(), correct);
            // «Лишнее» утверждение (эталона нет) ошибкой не считается — вне проверки;
            // сохранённая для него буква — это ввод ученика для отчёта, не вердикт.
            isCorrect = correct == null || correct.isBlank()
                    || (answer != null && correct.trim().equalsIgnoreCase(answer.trim()));
            return WorkItemAnswerDto.builder()
                    .taskItemId(item.getId())
                    .position(item.getPosition())
                    .mechanic(mechanic.name())
                    .prompt(item.getPrompt())
                    .data(item.getData())
                    .correctAnswer(pairCorrect)
                    .studentAnswer(pairAnswer)
                    .correct(isCorrect)
                    .attemptsCount(progress == null ? 0 : progress.getAnswerAttempts())
                    .hintsGiven(progress == null ? 0 : progress.getHintsGiven())
                    .build();
        }

        isCorrect = (correct == null || correct.isBlank())
                ? (answer == null || answer.isBlank())
                : answer != null && correct.trim().equalsIgnoreCase(answer.trim());
        return WorkItemAnswerDto.builder()
                .taskItemId(item.getId())
                .position(item.getPosition())
                .mechanic(mechanic != null ? mechanic.name() : null)
                .prompt(item.getPrompt())
                .data(item.getData())
                .correctAnswer(correct)
                .studentAnswer(answer)
                .correct(isCorrect)
                .attemptsCount(progress == null ? 0 : progress.getAnswerAttempts())
                .hintsGiven(progress == null ? 0 : progress.getHintsGiven())
                .build();
    }

    /** Проверка правильности ответа. */
    private boolean isAnswerCorrect(TaskItem item, String answer) {
        String correct = taskItemAnswers.expectedAnswer(item);
        if (correct == null || correct.isBlank()) {
            return answer == null || answer.isBlank();
        }
        return answer != null && correct.trim().equalsIgnoreCase(answer.trim());
    }

    /** Длительность сессии: нажал «Выполнять» (started_at) → «Завершить» (completed_at), секунды. */
    private Long durationSeconds(StudentWork work) {
        if (work.getStartedAt() == null || work.getCompletedAt() == null) {
            return null;
        }
        return Duration.between(work.getStartedAt(), work.getCompletedAt()).getSeconds();
    }

    private void assertTeacherOwnsStudent(Long teacherId, Long studentId) {
        boolean owns = studentProfileRepository.findByTeacherId(teacherId).stream()
                .anyMatch(p -> p.getUser().getId().equals(studentId));
        if (!owns) {
            throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
        }
    }

    private List<String> topicNames(Set<Topic> topics) {
        return topics.stream().map(Topic::getName).sorted().toList();
    }

    private List<String> taskTypeNames(Set<TaskType> types) {
        return types.stream().map(TaskType::getName).sorted().toList();
    }

    private String displayName(User user) {
        String full = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return full.isEmpty() ? user.getUserName() : full;
    }
}
