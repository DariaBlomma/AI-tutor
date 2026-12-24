package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.enums.TaskMechanic;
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
        TaskMechanic mechanic = item.getTask().getMechanic();
        if (mechanic == TaskMechanic.MATCHING) {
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
        TaskMechanic mechanic = item.getTask().getMechanic();
        return mechanic != TaskMechanic.MATCHING || matchingAnswer(item) != null;
    }

    /**
     * Ответ/эталон MATCHING для отчётов в виде пары «цифра+буква» (например, "1A"):
     * цифра — номер утверждения, как его вводил ученик, буква — вариант.
     * Единый формат для отчётов учителя и ученика, чтобы вывод не расходился.
     * Пустой ответ → null.
     */
    public String formatMatchingPair(int position, String answer) {
        if (answer == null || answer.isBlank()) {
            return null;
        }
        return (position + 1) + answer.trim().toUpperCase();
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
