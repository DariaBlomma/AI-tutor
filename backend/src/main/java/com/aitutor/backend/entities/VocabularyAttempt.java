package com.aitutor.backend.entities;

import com.aitutor.backend.enums.VocabularyAttemptKind;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Одна тренировка словаря учеником. {@link #kind} — по сроку (REVIEW) или все слова (PRACTICE);
 * {@link #status} — как у работы ученика: IN_PROGRESS (проходит, можно продолжить), PENDING_REVIEW
 * («Произношение» ждёт отметок учителя), COMPLETED. Завершается в момент ответа на последнее слово.
 * Таблица: vocabulary_attempts (миграция 045, статус — 046).
 */
@Getter
@Setter
@Entity
@Table(name = "vocabulary_attempts")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vocabulary_id", nullable = false)
    private Vocabulary vocabulary;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VocabularyAttemptKind kind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VocabularyAttemptStatus status;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    /** Момент ответа на последнее слово; null — попытка не закончена. */
    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "total_words", nullable = false)
    private Integer totalWords;

    /** До проверки учителя («Произношение») — 0, итог считается после отметок. */
    @Column(name = "correct_words", nullable = false)
    private Integer correctWords;

    /** Когда и кто поставил отметки учителя; заполняется на этапе проверки. */
    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    /** Ответы по словам в порядке показа. */
    @OneToMany(mappedBy = "attempt", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<VocabularyAttemptWord> words = new ArrayList<>();
}
