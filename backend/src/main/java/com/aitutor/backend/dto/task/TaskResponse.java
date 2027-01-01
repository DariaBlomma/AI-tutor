package com.aitutor.backend.dto.task;

import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import lombok.*;
import java.time.Instant;
import java.util.List;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponse {
    private Long id;
    private String publicId;
    private String name;
    private String previewText;
    private String instruction;
    private String context;
    private Boolean isMixed;
    /** Уровни CEFR задания (минимум один с миграции 021; у старых данных может быть пусто). */
    private Set<CefrLevel> levels;
    /** Тип экзамена: OGE / EGE (nullable = не указан). */
    private ExamType examType;
    /** Механика задания (ранее — ItemType на уровне TaskItem). */
    private TaskMechanic mechanic;
    private Set<TopicResponse> topics;
    private Set<TaskTypeResponse> taskTypes;
    private List<TaskItemResponse> items;
    private Instant createdAt;
    /** Автор задания — фронт скрывает действия (редактирование) для чужих заданий (админ может любое). */
    private Long createdById;
    /** Курсы, в которые добавлено задание. */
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
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    private String examMechanicCriteria;
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    private String source;
    /** Ссылка на источник; только для «своего» варианта (у фиксированных ссылка каноническая на фронте). */
    private String sourceUrl;
}
