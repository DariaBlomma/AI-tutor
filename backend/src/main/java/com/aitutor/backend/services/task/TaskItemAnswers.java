package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.enums.TaskMechanics;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

/**
 * Эталон ответа по пункту задания: для MATCHING — data.correctAnswer
 * (колонка correct_answer для MATCHING = NULL), для остальных форматов — correct_answer.
 * Единая точка правды для проверки (ExactMatchChecker) и отчётов
 * (StudentExecutionService/TeacherReportService), чтобы вердикты не расходились.
 */
@Component
@RequiredArgsConstructor
public class TaskItemAnswers {

    private final ObjectMapper objectMapper;

    public String expectedAnswer(TaskItem item) {
        TaskMechanics mechanics = item.getTask().getMechanics();
        if (mechanics == TaskMechanics.MATCHING) {
            return matchingAnswer(item);
        }
        return item.getCorrectAnswer();
    }

    /**
     * Сколько финальных ответов совпало с эталоном. «Лишние» утверждения matching
     * (без эталона) не считаются — единица сравнения для баллов экзамена это пары/ответы,
     * а не число пунктов.
     */
    public int countCorrectAnswers(List<StudentWorkItemProgress> progresses) {
        return (int) progresses.stream()
                .filter(p -> {
                    String correct = expectedAnswer(p.getTaskItem());
                    if (correct == null || correct.isBlank()) {
                        return false;
                    }
                    String answer = p.getStudentAnswer();
                    return answer != null && correct.trim().equalsIgnoreCase(answer.trim());
                })
                .count();
    }

    /**
     * Единица прогресса: для matching — только утверждения с эталоном (пары);
     * «лишние» утверждения (без пары в ключе ответа) не считаются нигде.
     * Для остальных форматов единица — сам пункт.
     */
    public boolean countsTowardsProgress(TaskItem item) {
        TaskMechanics mechanics = item.getTask().getMechanics();
        return mechanics != TaskMechanics.MATCHING || matchingAnswer(item) != null;
    }

    private String matchingAnswer(TaskItem item) {
        if (item.getData() == null || item.getData().isBlank()) {
            return null;
        }
        try {
            JsonNode data = objectMapper.readTree(item.getData());
            String answer = data.path("correctAnswer").asText(null);
            return (answer == null || answer.isBlank()) ? null : answer;
        } catch (Exception e) {
            return null;
        }
    }
}
