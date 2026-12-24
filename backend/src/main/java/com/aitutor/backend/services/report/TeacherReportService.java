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
import java.util.Set;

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
                completedAtFrom, completedAtTo);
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

        // Определяем тип задания
        boolean isMatching = isMatchingTask(progresses);

        // Для matching - только пары (с эталоном), для остальных - все items
        List<WorkItemAnswerDto> items;
        int errors;

        if (isMatching) {
            // Для matching: только пары (утверждения с эталоном), без "лишних"
            List<StudentWorkItemProgress> pairsProgresses = progresses.stream()
                    .filter(p -> taskItemAnswers.countsTowardsProgress(p.getTaskItem()))
                    .sorted(Comparator.comparing(p -> p.getTaskItem().getPosition()))
                    .toList();
            items = pairsProgresses.stream()
                    .map(p -> toItemAnswer(p, p.getTaskItem()))
                    .toList();
            errors = (int) pairsProgresses.stream()
                    .filter(p -> !isAnswerCorrect(p.getTaskItem(), p.getStudentAnswer()))
                    .count();
        } else {
            items = progresses.stream()
                    .sorted(Comparator.comparing(p -> p.getTaskItem().getPosition()))
                    .map(p -> toItemAnswer(p, p.getTaskItem()))
                    .toList();
            errors = countFinalErrors(progresses);
        }

        // Подсчет баллов: экзамены — по модели scoring механики; устные — баллы из проверки
        // учителя (work_reviews, scoring_model = manual), авто-подсчёта для них нет.
        Integer score = null;
        Integer maxScore = null;
        WorkReviewDto speakingReview = null;
        if (task.getMechanic().isSpeaking()) {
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
        List<String> speakingQuestions = task.getMechanic().isSpeaking()
                ? task.getItems().stream().map(TaskItem::getPrompt).toList()
                : null;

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
                .examMechanicName(task.getExamMechanic() == null ? null : task.getExamMechanic().getName())
                .build();
    }

    // ---------- helpers ----------

    private WorkItemAnswerDto toItemAnswer(StudentWorkItemProgress progress, TaskItem item) {
        String correct = taskItemAnswers.expectedAnswer(item);
        String answer = progress.getStudentAnswer();
        boolean isCorrect;
        TaskMechanic mechanic = item.getTask().getMechanic();

        // Для MATCHING форматируем ответы как пары (1-A)
        if (mechanic == TaskMechanic.MATCHING) {
            String pairAnswer = formatMatchingPair(item.getPosition(), answer);
            String pairCorrect = formatMatchingPair(item.getPosition(), correct);
            isCorrect = (correct == null || correct.isBlank())
                    ? (answer == null || answer.isBlank())
                    : answer != null && correct.trim().equalsIgnoreCase(answer.trim());
            return WorkItemAnswerDto.builder()
                    .taskItemId(item.getId())
                    .position(item.getPosition())
                    .mechanic(mechanic != null ? mechanic.name() : null)
                    .prompt(item.getPrompt())
                    .data(item.getData())
                    .correctAnswer(pairCorrect)
                    .studentAnswer(pairAnswer)
                    .correct(isCorrect)
                    .attemptsCount(progress.getAnswerAttempts())
                    .hintsGiven(progress.getHintsGiven())
                    .build();
        }

        isCorrect = (correct == null || correct.isBlank())
                // Пустой эталон («лишнее» утверждение matching): верно только отсутствие ответа.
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
                .attemptsCount(progress.getAnswerAttempts())
                .hintsGiven(progress.getHintsGiven())
                .build();
    }

    /** Форматирование ответа в виде пары для MATCHING (например, "1-A"). */
    private String formatMatchingPair(int position, String answer) {
        if (answer == null || answer.isBlank()) {
            return null;
        }
        return (position + 1) + answer.trim().toUpperCase();
    }

    /** Ошибки для превью: позиции, где ФИНАЛЬНЫЙ ответ ученика не совпал с эталоном. */
    private int countFinalErrors(List<StudentWorkItemProgress> progresses) {
        return (int) progresses.stream()
                .filter(p -> !isAnswerCorrect(p.getTaskItem(), p.getStudentAnswer()))
                .count();
    }

    /** Проверка, является ли задание MATCHING. */
    private boolean isMatchingTask(List<StudentWorkItemProgress> progresses) {
        return progresses.stream()
                .map(p -> p.getTaskItem().getTask().getMechanic())
                .anyMatch(m -> m == TaskMechanic.MATCHING);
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
