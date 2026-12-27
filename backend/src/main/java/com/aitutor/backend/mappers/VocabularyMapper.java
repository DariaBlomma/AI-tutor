package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.entities.Vocabulary;
import org.springframework.stereotype.Component;

/** Маппинг словарика в DTO. */
@Component
public class VocabularyMapper {

    public VocabularyResponse toResponse(Vocabulary vocabulary) {
        return VocabularyResponse.builder()
                .id(vocabulary.getId())
                .kind(vocabulary.getKind())
                .title(vocabulary.getTitle())
                .build();
    }
}
