package com.aitutor.backend.repositories.audio;

import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.enums.TranscriptionStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface AudioTranscriptionRepository extends JpaRepository<AudioTranscription, Long> {

    Optional<AudioTranscription> findByAudioFileId(Long audioFileId);

    /** Задача вместе с файлом записи (JOIN FETCH): воркер читает её вне транзакции, ленивую ссылку не достать. */
    @Query("SELECT t FROM AudioTranscription t JOIN FETCH t.audioFile WHERE t.id = :id")
    Optional<AudioTranscription> findWithFileById(@Param("id") Long id);

    /**
     * Захват задачи исполнителем: только PENDING → IN_PROGRESS. Возвращает 1, если задачу взяли,
     * 0 — если её уже взял другой запуск (дубликаты в исполнителе безопасны) или статус уже другой.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE AudioTranscription t
            SET t.status = com.aitutor.backend.enums.TranscriptionStatus.IN_PROGRESS,
                t.startedAt = :now
            WHERE t.id = :id AND t.status = com.aitutor.backend.enums.TranscriptionStatus.PENDING
            """)
    int claim(@Param("id") Long id, @Param("now") Instant now);

    /** Задачи, готовые к запуску: PENDING с наступившим (или не заданным) временем попытки. */
    @Query("""
            SELECT t.id FROM AudioTranscription t
            WHERE t.status = com.aitutor.backend.enums.TranscriptionStatus.PENDING
              AND (t.nextAttemptAt IS NULL OR t.nextAttemptAt <= :now)
            """)
    List<Long> findDueIds(@Param("now") Instant now);

    /** Зависшие попытки: задача взята, а результата нет дольше stale-after (например, рестарт контейнера). */
    List<AudioTranscription> findByStatusAndStartedAtBefore(TranscriptionStatus status, Instant startedBefore);
}
