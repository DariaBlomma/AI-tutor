package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyKind;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Ответ после создания словарика (просмотр словарей — на следующем этапе). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyResponse {

    private Long id;

    private VocabularyKind kind;

    private String title;
}
