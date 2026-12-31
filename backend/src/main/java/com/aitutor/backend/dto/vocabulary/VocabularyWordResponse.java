package com.aitutor.backend.dto.vocabulary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Строка словаря в ответе. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyWordResponse {

    private Long id;

    private String word;

    private String transcription;

    private String translation;

    private Integer sortOrder;
}
