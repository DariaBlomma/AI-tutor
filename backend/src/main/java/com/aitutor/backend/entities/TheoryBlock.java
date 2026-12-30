package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Переиспользуемый блок теории: название + текст (иллюстрации — отдельные секции урока).
 * Принадлежит учителю; уроки ссылаются на блок по id в секции THEORY контента урока.
 * Таблица: theory_blocks (миграция 038). Soft-delete через deletedAt.
 */
@Getter
@Setter
@Entity
@Table(name = "theory_blocks")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class TheoryBlock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    /** Владелец блока — учитель (редактировать/удалять может только он; читать — все учителя). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;

    /** Грамматический тип — тот же справочник task_types, что у заданий; страница теории фильтруется по нему. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "grammar_type_id")
    private TaskType grammarType;

    @Column(nullable = false, length = 200)
    private String title;

    /** Картинка блока (обязательна в форме); канонический URL /image/files/{publicId}. */
    @Column(name = "image_url", length = 500)
    private String imageUrl;

    /** Текст описания (необязателен — картинка главная). */
    @Column(columnDefinition = "TEXT")
    private String text;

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
