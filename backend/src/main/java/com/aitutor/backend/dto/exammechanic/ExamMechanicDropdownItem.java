package com.aitutor.backend.dto.exammechanic;

import com.aitutor.backend.enums.TaskMechanic;
import lombok.*;

/**
 * Элемент выпадающего списка экзамен-механик (drop-down для формы создания задания):
 * только ACTIVE-механики выбранного examType/года. Доступен учителю и админу.
 * Помимо подписи отдаём параметры формата (baseMechanics, formatRules, scoring), чтобы
 * форма создания могла отрисовать поля формата и провалидировать ответ по тем же правилам.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamMechanicDropdownItem {

    private Long id;
    /** Стабильный ключ механики (LISTENING/READING в имени — секция формата). */
    private String mechanicKey;
    /** Отображаемое название (с номером задания). */
    private String name;
    private String examTaskNumber;
    private Integer formatVersion;
    /** Базовая механика пункта (TaskMechanics); null для новых форматов. */
    private TaskMechanic mechanic;
    /** JSON-правила формата (layout/items/answer/...). */
    private String formatRules;
    /** JSON-модель скоринга (per_correct/deduction). */
    private String scoring;
    /** Критерии оценки (HTML из rich-редактора); null у механик без критериев. */
    private String criteria;
}
