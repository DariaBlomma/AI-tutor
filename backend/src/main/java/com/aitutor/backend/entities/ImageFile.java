package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

/**
 * Картинка, загруженная на сервер (материал устного монолога ЕГЭ — по аналогии с AudioFile).
 * Связь с заданием — через URL в context.imageUrls ('/image/files/' + publicId);
 * entity_type/entity_id заложены под будущие источники ('student_work' и т.п.), пока NULL.
 */
@Getter
@Setter
@Entity
@Table(name = "image_files")
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ImageFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Публичный id для URL выдачи /image/files/{publicId}; совпадает с именем файла на диске. */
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

    /** Имя файла на диске ({publicId}.{ext}) без пути: полный путь собирается из app.image.storage-path. */
    @Column(name = "storage_filename", nullable = false, length = 255)
    private String storageFilename;

    /** Тип сущности-владельца ('task' / 'student_work'); NULL — связь через tasks.context. */
    @Column(name = "entity_type", length = 20)
    private String entityType;

    @Column(name = "entity_id")
    private Long entityId;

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
