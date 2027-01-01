package com.aitutor.backend.dto.vocabulary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Слово словаря для вариантов мэтчинга знакомства: id строки и английское слово. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyMatchingWordResponse {

    /** id строки словаря. */
    private Long id;

    /** Английское слово. */
    private String word;
}
