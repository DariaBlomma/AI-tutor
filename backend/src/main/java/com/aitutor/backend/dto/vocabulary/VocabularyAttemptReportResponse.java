package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/**
 * Детальный отчёт по попытке (GET /student/vocabularies/attempts/{id}). Итоги (correctWords,
 * accuracyPercent) известны только для завершённой и проверенной попытки; для «Произношения»
 * на проверке и для незаконченной попытки они null.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAttemptReportResponse {

    private Long id;

    private VocabularyAttemptStatus status;

    private VocabularyMode mode;

    private Instant startedAt;

    /** null — попытка не закончена. */
    private Instant completedAt;

    /** Длительность прохождения, секунд (completedAt − startedAt); null — попытка не закончена. */
    private Long durationSeconds;

    private Integer totalWords;

    /** null — итог ещё не подведён. */
    private Integer correctWords;

    /** Доля правильных, % (округление до целого); null — итог ещё не подведён. */
    private Integer accuracyPercent;

    private Long vocabularyId;

    private String vocabularyTitle;

    private String courseName;

    /** null — словарь без урока. */
    private String lessonTitle;

    /** Разбор по словам в порядке показа. */
    private List<VocabularyAttemptReportWordResponse> words;
}
