package com.aitutor.backend.entities;

import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

/**
 * Версия экзамен-механики (каталог exam_mechanics, миграция 026).
 * Описывает формат задания конкретного экзамена/года: номер задания, базовый формат пункта,
 * параметры формата (format_rules) и модель баллов (scoring) в виде JSON.
 * Версии одной механики связываются mechanic_key; архив — status + soft-delete.
 *
 * <pre>
 * ПРАВИЛА ИМЕНОВАНИЯ mechanic_key:
 * Базовый формат: {EXAM}_{SECTION}[_{FORMAT}]
 *
 * 1. {EXAM}: EGE или OGE.
 * 2. {SECTION}: LISTENING, READING, GRAMMAR, WORD_FORMATION, VOCABULARY, WRITING, SPEAKING.
 * 3. {FORMAT}: MATCHING, TFNS, MCQ, GAP_FILL и т.д.
 *
 * ВАЖНО:
 * - {FORMAT} добавляется ТОЛЬКО если в секции существует несколько разных форматов заданий
 *   (например, в LISTENING есть MATCHING, TFNS и MCQ).
 * - Если формат в секции один и он очевиден (например, GRAMMAR), суффикс формата не нужен.
 * - НИКОГДА не используйте номер задания (1, 2, 19-24) в ключе. ФИПИ меняет нумерацию,
 *   а ключ должен оставаться стабильным идентификатором между годами.
 * </pre>
 */
@Getter
@Setter
@Entity
@Table(name = "exam_mechanics")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class ExamMechanic {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    /** Стабильная идентичность механики между версиями (например, EGE_LISTENING_MATCHING). */
    @Column(name = "mechanic_key", nullable = false, length = 64)
    private String mechanicKey;

    /** Тип экзамена версии: NONE / EGE / OGE. */
    @Enumerated(EnumType.STRING)
    @Column(name = "exam_type", nullable = false, length = 30)
    private ExamType examType;

    /** Год экзамена, к которому относится версия (например, 2027). */
    @Column(name = "exam_year", nullable = false)
    private Integer examYear;

    /** Номер задания: "1" или диапазон "19-24". */
    @Column(name = "exam_task_number", nullable = false, length = 16)
    private String examTaskNumber;

    @Column(nullable = false, length = 200)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "mechanic", length = 30)
    private TaskMechanic mechanic;

    /** Ключ валидаторов формата в коде. */
    @Column(name = "format_version", nullable = false)
    private Integer formatVersion;

    /** Ключ модели скоринга в коде (per_correct / deduction). */
    @Column(name = "scoring_model", nullable = false, length = 40)
    private String scoringModel;

    /** Параметры формата (JSONB): layout, items, answer и т.п. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "format_rules", nullable = false, columnDefinition = "jsonb")
    private String formatRules;

    /** Параметры баллов (JSONB): maxScore, perError, pointsPerCorrect и т.п. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String scoring;

    /**
     * Критерии оценки (HTML из rich-редактора, миграция 024): заранее заведённые тексты
     * оценивания, показываются учителю при просмотре задания/на проверке и ученику в отчёте.
     * Nullable: у механик без критериев (грамматика, аудирование) — NULL.
     */
    @Column(columnDefinition = "text")
    private String criteria;

    @Column(name = "valid_from_year", nullable = false)
    private Integer validFromYear;

    /** NULL = действует по настоящее время. */
    @Column(name = "valid_to_year")
    private Integer validToYear;

    /** Статус версии: ACTIVE / ARCHIVED. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    @Builder.Default
    private ExamMechanicStatus status = ExamMechanicStatus.ACTIVE;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
