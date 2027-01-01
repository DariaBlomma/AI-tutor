package com.aitutor.backend.dto.vocabulary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Слово в проверке «Произношения»: тексты из словаря, запись ученика и отметка учителя. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyReviewWordResponse {

    /** id строки ответа попытки — им подтверждается отметка. */
    private Long id;

    private Integer sortOrder;

    /** Английское слово и транскрипция — из строки словаря. */
    private String word;

    private String transcription;

    /** Перевод — подсказка учителю; null — строка словаря без перевода. */
    private String translation;

    /** Запись ученика (/audio/files/{publicId}); null — записи нет. */
    private String audioUrl;

    /** Отметка учителя; null — ещё не проверено. */
    private Boolean isCorrect;
}
