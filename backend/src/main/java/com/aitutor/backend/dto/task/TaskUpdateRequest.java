package com.aitutor.backend.dto.task;

import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

import java.util.List;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskUpdateRequest {

    /** Необязательное название: пустое = в UI показывается publicId. */
    @Size(max = 200)
    private String name;

    /** Необязательная инструкция; пустое значение очищает поле (edit in place). */
    @Size(max = 1000)
    private String instruction;

    private String context;

    /**
     * Источник задания (миграция 044): код фиксированного варианта (FIPI / RESHU_EGE / OUR_SITE)
     * или имя «своего» варианта; null/пусто = OUR_SITE («Наш сайт»).
     */
    @Size(max = 255, message = "Источник не длиннее 255 символов")
    private String source;

    /** Ссылка на источник: обязательна только для «своего» варианта — проверяет TaskService.resolveSource. */
    @Size(max = 1024, message = "Ссылка на источник не длиннее 1024 символов")
    private String sourceUrl;

    /**
     * Полный список пунктов: старые, отсутствующие в запросе, удаляются (orphanRemoval).
     * Может быть пустым только у формата без пунктов (устное «Интервью»); для остальных нужен
     * хотя бы один пункт — проверяет TaskContentValidator.validateItems.
     */
    @NotNull(message = "Пункты задания обязательны: передайте список (для задания без пунктов — пустой)")
    @Valid
    private List<TaskItemRequest> items;

    /** Уровни CEFR задания: минимум один, максимум два (миграция 021). */
    @NotEmpty(message = "Выберите хотя бы один уровень языка")
    @Size(min = 1, max = 2, message = "Максимум 2 уровня языка")
    private Set<CefrLevel> levels;

    /** Тип экзамена: NONE / OGE / EGE (nullable = NONE) — фильтр банка заданий. */
    private ExamType examType;

    /**
     * Механика задания (ранее — ItemType на уровне TaskItem).
     * Nullable для обратной совместимости.
     */
    private TaskMechanic mechanic;

    /** Экзамен-механика (конкретная версия); null — обычное задание (examType=NONE). */
    private Long examMechanicId;

    /** Первичность: true — обычное/родительское, false — потомок. null -> true. */
    private Boolean isPrimary;

    /** Родительское задание (обязателен, если isPrimary=false). */
    private Long parentTaskId;

    private Set<Long> topicIds;

    @NotEmpty(message = "Выберите хотя бы один тип задания")
    private Set<Long> taskTypeIds;

    /** Актуальный список курсов задания — полная синхронизация при обновлении. */
    private Set<Long> courseIds;
}
