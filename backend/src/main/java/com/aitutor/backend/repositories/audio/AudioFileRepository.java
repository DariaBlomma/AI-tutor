package com.aitutor.backend.repositories.audio;

import com.aitutor.backend.entities.AudioFile;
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
public interface AudioFileRepository extends JpaRepository<AudioFile, Long> {

    Optional<AudioFile> findByPublicId(UUID publicId);

    /**
     * Пессимистичная блокировка строки (SELECT ... FOR UPDATE): сериализует сохранение задания
     * с этим файлом (AudioFileService#assertAvailable) и удаление файла (cleanup) — оба берут
     * блокировку, поэтому проверка «файл ещё есть / на файл ещё есть ссылки» не гонит с другим.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM AudioFile a WHERE a.publicId = :publicId")
    Optional<AudioFile> findByPublicIdForUpdate(@Param("publicId") UUID publicId);

    /** Кандидаты cleanup: файлы, загруженные раньше отсечки (ссылки проверяются отдельно). */
    List<AudioFile> findByCreatedAtBefore(Instant cutoff);

    /** Файл, привязанный к сущности напрямую: запись ответа ученика — ('student_work', id работы). */
    Optional<AudioFile> findByEntityTypeAndEntityId(String entityType, Long entityId);

    /**
     * Записи учеников, которые пора удалить ежемесячной очисткой: работа проверена (COMPLETED)
     * раньше отсечки и запись ещё не удалена. Отсчёт хранения — от completed_at, то есть от
     * сохранения проверки учителем.
     */
    @Query("""
            SELECT a FROM AudioFile a
            WHERE a.entityType = :entityType
              AND EXISTS (SELECT 1 FROM StudentWork sw
                          WHERE sw.id = a.entityId
                            AND sw.status = com.aitutor.backend.enums.TaskAssignmentStatus.COMPLETED
                            AND sw.completedAt <= :cutoff
                            AND sw.recordingPurgedAt IS NULL)
            ORDER BY a.id
            """)
    List<AudioFile> findPurgeableStudentRecordings(@Param("entityType") String entityType,
                                                   @Param("cutoff") Instant cutoff);

    /** publicId записей, чья работа ещё существует — один запрос для пакетовой проверки ссылок в cleanup. */
    @Query("""
            SELECT a.publicId FROM AudioFile a
            WHERE a.entityType = :entityType AND a.entityId IS NOT NULL
              AND EXISTS (SELECT 1 FROM StudentWork sw WHERE sw.id = a.entityId)
            """)
    List<UUID> findPublicIdsWithLiveWork(@Param("entityType") String entityType);
}
