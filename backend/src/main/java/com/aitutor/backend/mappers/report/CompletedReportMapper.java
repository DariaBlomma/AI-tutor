package com.aitutor.backend.mappers.report;

import com.aitutor.backend.dto.report.ExamAttempt;
import com.aitutor.backend.dto.report.TaskAttempt;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.WorkReview;
import com.aitutor.backend.enums.ItemProgressStatus;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.WorkReviewRepository;
import com.aitutor.backend.services.report.ExamScoreCalculator;
import com.aitutor.backend.services.task.TaskItemAnswers;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;

/**
 * Полевой маппинг ВЫПОЛНЕННЫХ работ в DTO отчёта (Шаг 1).
 * Здесь только преобразование одной работы в TaskAttempt/ExamAttempt и извлечение метаданных
 * задания (mechanic/grammarTypes/topics/levels). Группировка по месяцам и заданиям, сортировка
 * и расчёт средних — на уровне сервиса (Шаг 2).
 */
@Component
@RequiredArgsConstructor
public class CompletedReportMapper {

    private final StudentWorkItemProgressRepository progressRepository;
    private final ExamScoreCalculator scoreCalculator;
    private final TaskItemAnswers taskItemAnswers;
    private final WorkReviewRepository workReviewRepository;

    /**
     * Попытка выполнения одной работы. correctItems — только пункты в статусе SOLVED
     * (решено верно), totalItems — общее число пунктов задания, percent — их отношение в %.
     */
    public TaskAttempt toAttempt(StudentWork work) {
        int correctItems = (int) progressRepository
                .countByStudentWorkIdAndStatus(work.getId(), ItemProgressStatus.SOLVED);
        int totalItems = totalItems(work.getTask());
        return TaskAttempt.builder()
                .workId(work.getId())
                .completedAt(work.getCompletedAt())
                .correctItems(correctItems)
                .totalItems(totalItems)
                .percent(percent(correctItems, totalItems))
                .executionVariant(work.getExecutionVariant())
                .build();
    }

    /**
     * Попытка выполнения экзаменационной работы. Верные пары/ответы — по финальным
     * ответам против эталонов (TaskItemAnswers), база сравнения — expectedAnswers из
     * модели scoring (для «Аудирование 1» — 6 пар, а не 7 утверждений). Балл — по модели
     * scoring механики: 2 — все пары верны, 1 — одна ошибка, 0 — две и более ошибок.
     * Устные работы — исключение: баллы выставляет учитель (work_reviews, scoring_model =
     * manual), авто-подсчёта нет; без проверки попытка получает 0.
     */
    public ExamAttempt toExamAttempt(StudentWork work, ExamMechanic mechanic) {
        if (mechanic.getMechanic() != null && mechanic.getMechanic().isManualReview()) {
            Integer maxScore = scoreCalculator.maxScore(mechanic);
            int score = workReviewRepository.findByStudentWorkId(work.getId())
                    .map(WorkReview::getScore)
                    .orElse(0);
            return ExamAttempt.builder()
                    .workId(work.getId())
                    .completedAt(work.getCompletedAt())
                    .score(score)
                    .maxScore(maxScore != null ? maxScore : 0)
                    .executionVariant(work.getExecutionVariant())
                    .build();
        }
        List<StudentWorkItemProgress> progresses = progressRepository.findByWorkIdWithItem(work.getId());
        int correctAnswers = taskItemAnswers.countCorrectAnswers(progresses);
        ExamScoreCalculator.ExamScore score = scoreCalculator.calculate(
                mechanic, correctAnswers, totalItems(work.getTask()));
        return ExamAttempt.builder()
                .workId(work.getId())
                .completedAt(work.getCompletedAt())
                .score(score.score())
                .maxScore(score.maxScore())
                .build();
    }



    /** Типы заданий (grammar types) — только имена, отсортированы по алфавиту. */
    public List<String> grammarTypes(Task task) {
        if (task == null || task.getTaskTypes() == null) {
            return List.of();
        }
        return task.getTaskTypes().stream()
                .map(tt -> tt.getName())
                .filter(Objects::nonNull)
                .sorted()
                .toList();
    }

    /** Темы — только имена, отсортированы по алфавиту; может быть пустым. */
    public List<String> topics(Task task) {
        if (task == null || task.getTopics() == null) {
            return List.of();
        }
        return task.getTopics().stream()
                .map(t -> t.getName())
                .filter(Objects::nonNull)
                .sorted()
                .toList();
    }

    /** Уровни CEFR задания как строки, отсортированы по алфавиту. */
    public List<String> levels(Task task) {
        if (task == null || task.getLevels() == null) {
            return List.of();
        }
        return task.getLevels().stream()
                .map(Enum::name)
                .sorted()
                .toList();
    }

    /** (correctItems / totalItems) * 100, округление до целого. 0, если пунктов нет. */
    public int percent(int correctItems, int totalItems) {
        if (totalItems <= 0) {
            return 0;
        }
        return (int) Math.round(correctItems * 100.0 / totalItems);
    }

    private int totalItems(Task task) {
        if (task == null || task.getItems() == null) {
            return 0;
        }
        return task.getItems().size();
    }
}
