package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

/**
 * Streak ученика по словарю: дни подряд с завершённой тренировкой по сроку (REVIEW). Строка
 * появляется после первой такой тренировки; строки нет — streak 0. Выученные слова и точность
 * не хранятся — считаются из vocabulary_progress и vocabulary_attempts (миграция 045).
 * Таблица: vocabulary_student_stats.
 */
@Getter
@Setter
@Entity
@Table(name = "vocabulary_student_stats")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyStudentStats {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "vocabulary_id", nullable = false)
    private Long vocabularyId;

    @Column(nullable = false)
    private Integer streak;

    @Column(name = "longest_streak", nullable = false)
    private Integer longestStreak;

    /** День последней завершённой тренировки по сроку; null — её ещё не было. */
    @Column(name = "last_review_date")
    private LocalDate lastReviewDate;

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
