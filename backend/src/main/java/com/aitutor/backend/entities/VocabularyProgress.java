package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Коробка Leitner и срок повторения слова у ученика. Строка появляется при первом ответе по сроку;
 * строки нет — слово новое и доступно сразу (считается Box 1). «Выучено» — слова в Box 5.
 * Удаление строки словаря удаляет её прогресс (ON DELETE CASCADE). Таблица: vocabulary_progress (045).
 */
@Getter
@Setter
@Entity
@Table(name = "vocabulary_progress")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    /** Строка словаря (vocabulary_words.id), к которой относится прогресс. */
    @Column(name = "word_id", nullable = false)
    private Long wordId;

    /** Коробка 1–5. */
    @Column(nullable = false)
    private Integer box;

    /** День следующего повторения; null — срока ещё нет, слово доступно сразу. */
    @Column(name = "next_review_date")
    private LocalDate nextReviewDate;

    @Column(name = "correct_count", nullable = false)
    private Integer correctCount;

    @Column(name = "wrong_count", nullable = false)
    private Integer wrongCount;

    /** Последний ответ по сроку. */
    @Column(name = "last_answered_at")
    private Instant lastAnsweredAt;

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
