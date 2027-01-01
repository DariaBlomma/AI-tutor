package com.aitutor.backend.dto.vocabulary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Слово попытки в ответе на старт/продолжение. Ученику показывается только вопрос: «Новым словам»
 * достаточно перевода (английское слово — ответ, в попытку не отдаётся), «Произношению» — слово
 * с транскрипцией. answer / audioUrl — уже сохранённый ответ, по нему клиент продолжает с первого
 * неотвеченного слова.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAttemptWordResponse {

    /** id строки ответа попытки — им подтверждается ответ. */
    private Long id;

    private Integer sortOrder;

    /** Вопрос ученику: перевод («Новые слова») или само слово («Произношение»). */
    private String prompt;

    /** Только для «Произношения»; null — «Новые слова». */
    private String transcription;

    /** Английское слово — только когда показывается мэтчинг («Новые слова»); иначе null. */
    private String word;

    /** Сохранённый печатный ответ; null — текста нет. */
    private String answer;

    /** Верность сохранённого ответа; null — ответа нет или это запись («Произношение» ждёт учителя). */
    private Boolean isCorrect;

    /** URL сохранённой записи (/audio/files/{publicId}); null — записи нет. */
    private String audioUrl;
}
