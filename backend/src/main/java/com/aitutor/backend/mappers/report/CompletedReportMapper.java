package com.aitutor.backend.mappers.report;

import com.aitutor.backend.dto.report.ExamAttempt;
import com.aitutor.backend.dto.report.TaskAttempt;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.enums.ItemProgressStatus;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.services.report.ExamScoreCalculator;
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
                .build();
    }

    /**
     * Попытка выполнения экзаменационной работы. Балл — по модели scoring механики
     * (для «Аудирование 1»: 2 — без ошибок, 1 — одна ошибка, 0 — две и более).
     */
    public ExamAttempt toExamAttempt(StudentWork work, ExamMechanic mechanic) {
        int correctItems = (int) progressRepository
                .countByStudentWorkIdAndStatus(work.getId(), ItemProgressStatus.SOLVED);
        int totalItems = totalItems(work.getTask());
        ExamScoreCalculator.ExamScore score = scoreCalculator.calculate(mechanic, correctItems, totalItems);
        return ExamAttempt.builder()
                .workId(work.getId())
                .completedAt(work.getCompletedAt())
                .score(score.score())
                .maxScore(score.maxScore())
                .build();
    }

    /** Механика задания — первый тип пункта (itemType) по порядку position. */
    public String mechanic(Task task) {
        if (task == null || task.getItems() == null) {
            return null;
        }
        return task.getItems().stream()
                .map(TaskItem::getItemType)
                .filter(Objects::nonNull)
                .map(Enum::name)
                .findFirst()
                .orElse(null);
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
