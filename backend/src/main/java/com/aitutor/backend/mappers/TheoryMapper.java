package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.theory.TheoryBlockResponse;
import com.aitutor.backend.entities.TheoryBlock;
import org.springframework.stereotype.Component;

import java.util.List;

/** Маппинг блока теории в DTO. */
@Component
public class TheoryMapper {

    public TheoryBlockResponse toResponse(TheoryBlock block, boolean isOwned) {
        return TheoryBlockResponse.builder()
                .id(block.getId())
                .title(block.getTitle())
                .images(List.copyOf(block.getImages() == null ? List.of() : block.getImages()))
                .text(block.getText())
                .grammarTypeId(block.getGrammarType() == null ? null : block.getGrammarType().getId())
                .isOwned(isOwned)
                .createdAt(block.getCreatedAt())
                .updatedAt(block.getUpdatedAt())
                .build();
    }
}
