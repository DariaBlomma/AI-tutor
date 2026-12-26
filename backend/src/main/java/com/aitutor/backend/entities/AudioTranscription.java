package com.aitutor.backend.entities;

import com.aitutor.backend.enums.TranscriptionStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Автоматическая расшифровка записи ученика (audio_transcriptions, миграция 030), 1:1 к файлу
 * записи. Одновременно это строка очереди: исполнитель берёт задачи в PENDING с наступившим
 * next_attempt_at, повторы идут с задержкой, после max-attempts задача остаётся в FAILED до
 * ручного повтора. Хранится только итоговый текст (абзацы через пустую строку).
 */
@Getter
@Setter
@Entity
@Table(name = "audio_transcriptions")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class AudioTranscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "audio_file_id", nullable = false, unique = true)
    private AudioFile audioFile;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private TranscriptionStatus status = TranscriptionStatus.PENDING;

    /** Распознанный текст; абзацы разделены пустой строкой. Заполнен в READY. */
    @Column(columnDefinition = "text")
    private String text;

    /** Провайдер и модель последней попытки — чтобы понимать, чем получен текст. */
    @Column(length = 40)
    private String provider;

    @Column(length = 80)
    private String model;

    /** Причина последнего сбоя — коротко, без ключей и тел ответа провайдера. */
    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;

    /** Число неудачных попыток. */
    @Column(nullable = false)
    @Builder.Default
    private Integer attempts = 0;

    /** Раньше этого момента исполнитель задачу не берёт (задержка перед повтором). */
    @Column(name = "next_attempt_at")
    private Instant nextAttemptAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Старт текущей попытки — по нему ищутся зависшие задачи после рестарта. */
    @Column(name = "started_at")
    private Instant startedAt;

    /** Момент окончательного результата: READY или FAILED с исчерпанными попытками. */
    @Column(name = "finished_at")
    private Instant finishedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
