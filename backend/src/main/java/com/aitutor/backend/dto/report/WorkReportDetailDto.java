package com.aitutor.backend.dto.report;

import com.aitutor.backend.dto.speaking.WorkRecordingDto;
import com.aitutor.backend.dto.speaking.WorkReviewDto;
import com.aitutor.backend.enums.TaskMechanic;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/**
 * Уровень 3: детали одной ВЫПОЛНЕННОЙ работы (student_work со статусом COMPLETED).
 * Доступ только для завершённых — на ASSIGNED/IN_PROGRESS/EXPIRED/CANCELLED сервис
 * бросает ConflictException (409): смотреть прогресс можно только по выполненным.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkReportDetailDto {

    private Long workId;
    private Long studentId;
    private String studentName;

    private Long taskId;
    private String taskPublicId;
    private String taskName;
    /** Инструкция задания («что нужно сделать») — показывается в отчёте устных работ. */
    private String taskInstruction;
    private List<String> topics;
    private List<String> taskTypes;
    private Boolean isMixed;

    /** Механика задания (tasks.mechanic, на уровне Task). */
    private TaskMechanic mechanic;

    /** Контекст задания (материал для монологa/TFNS и т.п.) из банка заданий. */
    private String context;

    private Instant startedAt;
    private Instant completedAt;

    /** Длительность выполнения: completed_at − started_at (секунды). */
    private Long durationSeconds;

    /** Количество ошибок по финальным ответам позиций. */
    private int errorsCount;

    /** Набранные баллы (экзамен — по модели scoring; устные — из проверки учителя). */
    private Integer score;

    /** Максимальный балл (экзамен — по модели scoring; устные — maxScore механики). */
    private Integer maxScore;

    /** Позиции задания с ответами ученика и эталоном, по порядку position. */
    private List<WorkItemAnswerDto> items;

    /** Комментарий ИИ. Сейчас всегда null — поле готово под будущую AI-интеграцию, заглушек нет. */
    private String aiComment;

    /** Проверка учителя устной работы: расшифровка, ошибки, комментарий (null для других форматов). */
    private WorkReviewDto speakingReview;

    /** Вопросы устного «Диалог-расспроса» (task_items.prompt); null для остальных форматов. */
    private List<String> speakingQuestions;

    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    private String examMechanicName;

    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    private String examMechanicCriteria;

    /** Запись устного ответа ученика (пока не удалена очисткой); null — записи нет или она для этой механики не предусмотрена. */
    private WorkRecordingDto recording;

    /** true — запись была, но её удалила ежемесячная очистка (иначе записи не было: аудио сдано вне сайта). */
    private boolean recordingPurged;

    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    private String source;

    /** Ссылка на источник; только для «своего» варианта (у фиксированных ссылка каноническая на фронте). */
    private String sourceUrl;

}
