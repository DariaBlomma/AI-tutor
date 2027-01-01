package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyAttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Результат сохранённого ответа (текст или запись). Последний ответ завершает попытку в том же
 * запросе — статус становится PENDING_REVIEW («Произношение») или COMPLETED («Новые слова»),
 * по нему клиент уходит на детальный отчёт.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAnswerResponse {

    private Long attemptId;

    private VocabularyAttemptStatus status;

    /** Верность печатного ответа («Новые слова») — сразу на экране прохождения; записи — null. */
    private Boolean isCorrect;

    /** Правильное слово при ошибке — показать после «Проверить»; при верном ответе и у записей — null. */
    private String correctWord;
}
