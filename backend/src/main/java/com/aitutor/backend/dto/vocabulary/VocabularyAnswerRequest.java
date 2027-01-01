package com.aitutor.backend.dto.vocabulary;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Тело ответа словом («Новые слова», POST /student/vocabularies/attempts/{id}/answers). */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VocabularyAnswerRequest {

    /** id строки ответа попытки (из ответа старта), не id строки словаря. */
    @NotNull(message = "Не указано слово")
    private Long wordId;

    /** Печатный ответ ученика; пустой (после trim) сервис не принимает. */
    @Size(max = 500, message = "Ответ — не длиннее 500 символов")
    private String answer;
}
