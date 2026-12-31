package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

/**
 * Ответ ученика на слово в тренировке — строка детального отчёта. Слово, транскрипция и перевод —
 * снимок на момент тренировки: правка словаря не меняет старые отчёты (word_id при удалении строки
 * становится NULL). Ответ — текст («Новые слова») или запись аудио («Произношение»).
 * is_correct: текст проверяется сразу, аудио — учителем после завершения (до отметки NULL).
 * Таблица: vocabulary_attempt_words (миграция 045, is_correct nullable — 046).
 */
@Getter
@Setter
@Entity
@Table(name = "vocabulary_attempt_words")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyAttemptWord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "attempt_id", nullable = false)
    private VocabularyAttempt attempt;

    /** Строка словаря на момент тренировки; null — строку удалили. */
    @Column(name = "word_id")
    private Long wordId;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String word;

    @Column(columnDefinition = "TEXT")
    private String transcription;

    @Column(columnDefinition = "TEXT")
    private String translation;

    /** Печатный ответ ученика («Новые слова»). */
    @Column(name = "student_answer", columnDefinition = "TEXT")
    private String studentAnswer;

    /** Запись ученика («Произношение»); null — записи нет или её удалила очистка аудио. */
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "audio_file_id")
    private AudioFile audioFile;

    /** null — правильность неизвестна (аудио ждёт отметки учителя). */
    @Column(name = "is_correct")
    private Boolean isCorrect;

    /** Отвечено ли слово: текст или запись. */
    public boolean isAnswered() {
        return studentAnswer != null || audioFile != null;
    }
}
