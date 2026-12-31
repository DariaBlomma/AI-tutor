package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyMode;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Ответ после создания словарика со страницы урока. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyResponse {

    private Long id;

    private VocabularyMode mode;

    private String title;
}
