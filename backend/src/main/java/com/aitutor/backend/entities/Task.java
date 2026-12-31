package com.aitutor.backend.entities;

import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Getter
@Setter
@Entity
@Table(name = "tasks")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Task {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @Column(name = "public_id", nullable = false, unique = true, updatable = false, length = 20)
    private String publicId;

    /** Необязательное название (миграция 017): пустое = в UI показывается publicId. */
    @Column(length = 200)
    private String name;

    @Column(name = "preview_text", columnDefinition = "TEXT")
    private String previewText;

    /** Необязательная инструкция для ученика (миграция 018): «что нужно сделать в задании». */
    @Column(name = "instruction", length = 1000)
    private String instruction;

    @Column(nullable = false)
    @Builder.Default
    private Boolean isMixed = false;

    /**
     * Уровни CEFR задания (миграция 021): минимум один обязателен, задание может иметь несколько.
     * level — reserved word в H2, поэтому таблица task_levels и поле levels.
     * Set, а не List: уровни — это набор тегов (как topics/taskTypes), порядок не имеет смысла,
     * а List + @OrderColumn требовал бы служебной колонки levels_order (миграции 021/022).
     */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "task_levels", joinColumns = @JoinColumn(name = "task_id"))
    @Column(name = "level", nullable = false, length = 4)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Set<com.aitutor.backend.enums.CefrLevel> levels = new HashSet<>();

    /** Тип экзамена (миграции 020/027): NONE / OGE / EGE; NONE — обычное задание (по умолчанию). */
    @Enumerated(EnumType.STRING)
    @Column(name = "exam_type", nullable = false, length = 30)
    @Builder.Default
    private ExamType examType = ExamType.NONE;

    /**
     * Механика задания.
     */
    @NonNull
    @Enumerated(EnumType.STRING)
    @Column(name = "mechanic", length = 30, nullable = false)
    private TaskMechanic mechanic;

    /**
     * Первичность задания (миграция 027): true — обычное/родительское задание, false — потомок.
     */
    @Column(name = "is_primary", nullable = false)
    @Builder.Default
    private Boolean isPrimary = true;

    /** Родительское (primary) задание для потомков (миграция 027). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_task_id")
    private Task parentTask;

    /** Конкретная версия экзамен-механики (миграция 027). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_mechanic_id")
    private ExamMechanic examMechanic;

    /** Снимок номера задания экзамена на момент создания (миграция 027). */
    @Column(name = "exam_task_number", length = 16)
    private String examTaskNumber;

    /** Снимок модели скоринга на момент создания (миграция 027). */
    @Column(name = "scoring_model", length = 40)
    private String scoringModel;

    /** Снимок версии формата на момент создания (миграция 027). */
    @Column(name = "format_version")
    private Integer formatVersion;

    /**
     * Источник задания (миграция 044): код фиксированного варианта (FIPI / RESHU_EGE / OUR_SITE)
     * или свободный текст имени для «своего» варианта. Ссылка фиксированных источников — в константах фронта.
     */
    @Column(nullable = false, length = 255)
    @Builder.Default
    private String source = "OUR_SITE";

    /** Ссылка на источник: только для «своего» варианта (обязательна), у фиксированных NULL. */
    @Column(name = "source_url", length = 1024)
    private String sourceUrl;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String context;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "task_topics",
            joinColumns = @JoinColumn(name = "task_id"),
            inverseJoinColumns = @JoinColumn(name = "topic_id")
    )
    @Builder.Default
    private Set<Topic> topics = new HashSet<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "task_task_types",
            joinColumns = @JoinColumn(name = "task_id"),
            inverseJoinColumns = @JoinColumn(name = "task_type_id")
    )
    @Builder.Default
    private Set<TaskType> taskTypes = new HashSet<>();

    /**
     * Пункты задания — bag (List без @OrderColumn). При join fetch вместе с другими коллекциями
     * Hibernate не убирает дубли строк: каждый пункт попадал сюда по разу на каждую комбинацию
     * типа/темы/уровня задания. Поэтому пункты не входят в EntityGraph'ы TaskRepository и грузятся
     * отдельным запросом, а батч — чтобы список банка не делал запрос на каждое задание.
     */
    @BatchSize(size = 50)
    @OneToMany(mappedBy = "task", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @Builder.Default
    private List<TaskItem> items = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }

    /**
     * publicId генерируется из отдельной SQL-последовательности task_public_id_seq
     * ДО persist (см. TaskService.create и PublicIdGenerator) — значение попадает сразу
     * в INSERT, UPDATE после вставки не требуется.
     */
}
