package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/** Попытка для прохождения (POST /student/vocabularies/{id}/attempts — старт или продолжение). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAttemptSessionResponse {

    private Long id;

    private Long vocabularyId;

    private String title;

    private VocabularyMode mode;

    private VocabularyAttemptStatus status;

    private Instant startedAt;

    /**
     * Этап знакомства перед вписыванием («Новые слова»): слова попытки ещё не учились и не отвечены —
     * сначала мэтчинг (у слов заполнено поле word), потом вписывание. false — сразу вписывание.
     */
    private Boolean showMatching;

    /** Варианты мэтчинга — все слова словаря; заполняется только при showMatching. */
    private List<VocabularyMatchingWordResponse> matchingWords;

    /** Слова попытки в порядке показа с уже сохранёнными ответами. */
    private List<VocabularyAttemptWordResponse> words;
}
