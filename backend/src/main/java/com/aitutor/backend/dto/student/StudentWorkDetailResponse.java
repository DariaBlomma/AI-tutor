package com.aitutor.backend.dto.student;

import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.Set;

/**
 * Полный контент назначенной работы для экрана выполнения: задание целиком
 * (без правильных ответов) + текущий прогресс по каждому пункту.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentWorkDetailResponse {

    private Long workId;
    private Long taskId;
    private String taskPublicId;
    private String taskName;
    /** Инструкция задания («что нужно сделать») — есть у любого типа заданий. */
    private String instruction;
    /**
     * JSON-контекст задания (tasks.context): материал (TEXT/AUDIO) и, для аудирования, утверждения.
     * Без transcript — расшифровку записи диктора ученик получает только в отчёте по выполненной работе.
     */
    private String context;
    private TaskAssignmentStatus status;
    private Instant deadline;
    private Instant startedAt;
    private Instant completedAt;
    private List<StudentTaskItemDto> items;
    private List<StudentItemProgressDto> progress;
    /** Уровни CEFR задания (чипы в карточке). */
    private Set<String> levels;
    /** Типы заданий (чипы). */
    private List<TaskTypeResponse> taskTypes;
    /** Темы (чипы). */
    private List<TopicResponse> topics;
    /** Механика задания (tasks.mechanic, на уровне Task). */
    private TaskMechanic mechanic;
    /** Флаг смешанного задания. */
    private Boolean isMixed;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    private String examMechanicName;
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    private String source;
    /** Ссылка на источник; только у «своего» варианта (у фиксированных ссылка каноническая на фронте). */
    private String sourceUrl;
    /** Вариант выполнения (тренировка или контрольная) — от него зависит режим записи устного ответа. */
    private ExecutionVariant executionVariant;
}
