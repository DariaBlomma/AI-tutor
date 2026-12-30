package com.aitutor.backend.dto.theory;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/** Блок теории из библиотеки учителя. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TheoryBlockResponse {

    private Long id;

    private String title;

    /** Картинки блока (канонические URL /image/files/{publicId}, минимум одна). */
    private List<String> images;

    private String text;

    /** Грамматический тип (task_types) — по нему страница теории фильтрует список. */
    private Long grammarTypeId;

    /** Создан ли блок текущим учителем (редактирование/удаление — только у владельца). */
    private boolean isOwned;

    private Instant createdAt;

    private Instant updatedAt;
}
