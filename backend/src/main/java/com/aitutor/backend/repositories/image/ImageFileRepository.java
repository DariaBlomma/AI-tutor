package com.aitutor.backend.repositories.image;

import com.aitutor.backend.entities.ImageFile;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ImageFileRepository extends JpaRepository<ImageFile, Long> {

    Optional<ImageFile> findByPublicId(UUID publicId);

    /**
     * Пессимистичная блокировка строки (SELECT ... FOR UPDATE): сериализует сохранение задания
     * с этим файлом (ImageFileService#assertAvailable) и удаление файла (cleanup) — как у аудио.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM ImageFile i WHERE i.publicId = :publicId")
    Optional<ImageFile> findByPublicIdForUpdate(@Param("publicId") UUID publicId);

    /** Кандидаты cleanup: файлы, загруженные раньше отсечки (ссылки проверяются отдельно). */
    List<ImageFile> findByCreatedAtBefore(Instant cutoff);
}
