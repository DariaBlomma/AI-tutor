package com.aitutor.backend.entities;

import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.LessonStyle;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;

/**
 * Урок учебного каталога, привязанный к курсу (courses). Верстка страниц уроков живёт на фронте;
 * слаг — стабильный идентификатор, по которому фронт решает, какую вьюху рисовать.
 * Справочники (темы, грам-типы, уровни CEFR) — те же, что у заданий.
 * Таблица: lessons (миграция 031). Soft-delete через deletedAt.
 */
@Getter
@Setter
@Entity
@Table(name = "lessons")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Lesson {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    /** Человекочитаемый id («lesson-1-all-tenses»): мост «запись в БД → фронтовая вьюха». */
    @Column(nullable = false, length = 120)
    private String slug;

    @Column(nullable = false, length = 200)
    private String title;

    /** Порядок урока внутри курса (отображение по нему, заполняется автоматически). */
    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    /** Создатель урока — учитель. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    /**
     * Уровни CEFR урока: минимум один обязателен, максимум два (как у заданий).
     * level — reserved word, поэтому таблица lesson_levels и поле levels.
     */
    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "lesson_levels", joinColumns = @JoinColumn(name = "lesson_id"))
    @Column(name = "level", nullable = false, length = 4)
    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Set<CefrLevel> levels = new HashSet<>();

    /** Лексические темы — тот же справочник topics, что у заданий. */
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "lesson_topics",
            joinColumns = @JoinColumn(name = "lesson_id"),
            inverseJoinColumns = @JoinColumn(name = "topic_id")
    )
    @Builder.Default
    private Set<Topic> topics = new HashSet<>();

    /** Грамматические типы — тот же справочник task_types, что у заданий. */
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "lesson_task_types",
            joinColumns = @JoinColumn(name = "lesson_id"),
            inverseJoinColumns = @JoinColumn(name = "task_type_id")
    )
    @Builder.Default
    private Set<TaskType> taskTypes = new HashSet<>();

    /** Стиль оформления урока: новогодний или обычный (миграция 038). */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private LessonStyle style = LessonStyle.CASUAL;

    /**
     * Контент секций урока (warm up, word bank, gap-тексты, аудио, speaking и т.д.) —
     * один JSON-документ { version, sections: [...] }, валидируется LessonContentValidator.
     * NULL — контент ещё не собран (старые хардкод-уроки до пересборки в конструкторе).
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private String content;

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
