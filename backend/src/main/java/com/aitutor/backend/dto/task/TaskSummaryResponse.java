package com.aitutor.backend.dto.task;

import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import lombok.*;

import java.time.Instant;
import java.util.Set;

/**
 * Лёгкое представление задания для общего списка (банк заданий).
 * Контент (items) не отдаётся — только метаинформация и превью.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskSummaryResponse {
    private Long id;
    private String publicId;
    private String name;
    private String previewText;
    private Boolean isMixed;
    /** Уровни CEFR задания (чипы/фильтр в банке; у старых данных может быть пусто). */
    private Set<CefrLevel> levels;
    /** Тип экзамена: OGE / EGE (чипы/фильтр в банке). */
    private ExamType examType;
    private TaskMechanic mechanic;
    private Set<TopicResponse> topics;
    private Set<TaskTypeResponse> taskTypes;
    private Integer itemCount;
    private Instant createdAt;
    /** Автор задания — фронт скрывает действия для чужих заданий. */
    private Long createdById;
    /** Курсы, в которые добавлено задание (чипы в карточке). */
    private Set<Long> courseIds;
    /** Первичность: true — обычное/родительское, false — потомок. */
    private Boolean isPrimary;
    /** id родительского задания (для потомков). */
    private Long parentTaskId;
    /** id экзамен-механики (null для обычных заданий). */
    private Long examMechanicId;
    /** Номер задания экзамена (снимок). */
    private String examTaskNumber;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    private String examMechanicName;
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    private String source;
    /** Ссылка на источник; только для «своего» варианта (у фиксированных ссылка каноническая на фронте). */
    private String sourceUrl;
}
