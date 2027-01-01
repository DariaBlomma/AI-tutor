package com.aitutor.backend.dto.vocabulary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Слово в детальном отчёте по попытке: снимок слова, ответ ученика и результат. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAttemptReportWordResponse {

    private Integer sortOrder;

    private String word;

    private String transcription;

    private String translation;

    /** Печатный ответ ученика; null — «Произношение». */
    private String studentAnswer;

    /** Запись ученика (/audio/files/{publicId}); null — записи нет или её удалила очистка. */
    private String audioUrl;

    /** null — правильность неизвестна (запись ждёт отметки учителя). */
    private Boolean isCorrect;
}
