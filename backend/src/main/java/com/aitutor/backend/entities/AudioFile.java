package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Аудиофайл, загруженный на сервер (альтернатива внешней ссылке в tasks.context.audioUrl).
 * Связь с заданием — через URL в context ('/audio/files/' + publicId), тогда entity_type/entity_id
 * равны NULL. Запись устного ответа ученика связывается напрямую: entity_type = 'student_work',
 * entity_id = id работы (одна запись на работу).
 */
@Getter
@Setter
@Entity
@Table(name = "audio_files")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AudioFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Публичный id для URL выдачи /audio/files/{publicId}; совпадает с именем файла на диске. */
    @Column(name = "public_id", nullable = false, unique = true, updatable = false)
    private UUID publicId;

    /** Имя файла у загрузившего — только для показа в UI, в путь на диске не попадает. */
    @Column(name = "original_filename", nullable = false)
    private String originalFilename;

    /** MIME, определённый по magic bytes (не из Content-Type запроса и не из имени файла). */
    @Column(name = "mime_type", nullable = false, length = 64)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private Long sizeBytes;

    /** Имя файла на диске ({publicId}.{ext}) без пути: полный путь собирается из app.audio.storage-path. */
    @Column(name = "storage_filename", nullable = false, length = 255)
    private String storageFilename;

    /** Тип сущности-владельца ('student_work'); NULL — файл учителя, связь через tasks.context. */
    @Column(name = "entity_type", length = 20)
    private String entityType;

    @Column(name = "entity_id")
    private Long entityId;

    /** Длительность записи ученика в секундах (прислана клиентом при сдаче); у файлов учителя NULL. */
    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        createdAt = Instant.now();
    }
}
