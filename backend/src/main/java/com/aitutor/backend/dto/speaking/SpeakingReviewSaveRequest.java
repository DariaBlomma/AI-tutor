package com.aitutor.backend.dto.speaking;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Запрос на сохранение проверки устной работы. Баллы — строго целые 0..maxScore
 * (верхняя граница проверяет сервис по scoring экзамен-механики). Расшифровка обязательна.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SpeakingReviewSaveRequest {

    /** Расшифровка устного ответа ученика (HTML из Tiptap). */
    @NotBlank(message = "Заполните расшифровку ответа")
    private String transcriptHtml;

    @NotNull(message = "Выставьте баллы")
    @Min(value = 0, message = "Баллы не могут быть меньше 0")
    private Integer score;

    /** Ошибки с цветной разметкой (необязательно). */
    private String errorsHtml;

    /** Комментарий с цветной разметкой (необязательно). */
    private String commentHtml;
}
