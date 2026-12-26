package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

/**
 * Ежемесячно (1-го числа) удаляет записи устных ответов проверенных работ, проверенных раньше
 * срока хранения (app.audio.recording-retention): у ученика остаётся время посмотреть результат
 * с аудио. Непроверенные записи не трогает; проверка учителя остаётся без изменений.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class StudentRecordingPurgeJob {

    private final AudioFileRepository audioFileRepository;
    private final AudioFileService audioFileService;
    private final AppConfig appConfig;

    @Scheduled(cron = "${app.audio.recording-purge-cron:0 0 5 1 * *}")
    public void purgeReviewed() {
        Instant cutoff = Instant.now().minus(appConfig.getAudio().getRecordingRetention());
        List<AudioFile> candidates = audioFileRepository.findPurgeableStudentRecordings(
                AudioFileService.STUDENT_WORK_ENTITY_TYPE, cutoff);
        int purged = 0;
        for (AudioFile recording : candidates) {
            // Через прокси сервиса: своя транзакция на файл и перепроверка критерия под ней.
            if (audioFileService.purgeStudentRecording(recording, cutoff)) {
                purged++;
            }
        }
        log.info("Очистка записей ответов учеников: кандидатов {}, удалено {}", candidates.size(), purged);
    }
}
