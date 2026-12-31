package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Строка словаря: слово, транскрипция и перевод (чистый текст без разметки). В форме словаря
 * каждый столбец вводится своим textarea, строка N одного поля = строка N словаря.
 * Таблица: vocabulary_words (миграция 035, столбцы word/transcription/translation — 043).
 */
@Getter
@Setter
@Entity
@Table(name = "vocabulary_words")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class VocabularyWord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vocabulary_id", nullable = false)
    private Vocabulary vocabulary;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String word;

    /**
     * Транскрипция и перевод: в новой форме словаря обязательны, в БД пока nullable —
     * старым строкам и форме словарика на странице урока взять их неоткуда (заполнение
     * данных и NOT NULL — отдельный шаг).
     */
    @Column(columnDefinition = "TEXT")
    private String transcription;

    @Column(columnDefinition = "TEXT")
    private String translation;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }
}
