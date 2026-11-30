package com.aitutor.backend.dto.exammechanic;

import lombok.*;

/**
 * Элемент выпадающего списка экзамен-механик (drop-down для формы создания задания):
 * только ACTIVE-механики выбранного examType/года. Доступен учителю и админу.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamMechanicDropdownItem {

    private Long id;
    /** Отображаемое название (с номером задания). */
    private String name;
    private String examTaskNumber;
    private Integer formatVersion;
}
