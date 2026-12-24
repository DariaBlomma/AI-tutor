package com.aitutor.backend.dto.speaking;

import com.aitutor.backend.enums.TaskMechanic;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Данные для формы проверки учителем устной работы: задание (название/инструкция/материал),
 * вопросы «Диалог-расспроса», максимум балла из scoring экзамен-механики и сохранённая
 * проверка (если уже есть — правка допустима).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SpeakingReviewFormDto {

    private Long workId;

    private Long taskId;

    private String taskPublicId;

    private String taskName;

    private String taskInstruction;

    private TaskMechanic mechanic;

    /** Общий материал задания (для «Интервью» — аудио в context AUDIO). */
    private String context;

    /** Вопросы «Диалог-расспроса» по порядку; пусто для «Интервью». */
    private List<String> questions;

    /** Максимум балла (exam_mechanics.scoring.maxScore); null — механика не задала максимум. */
    private Integer maxScore;

    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    private String criteria;

    /** Сохранённая проверка; null — работа ещё не проверена. */
    private WorkReviewDto review;

    private String studentName;
}
