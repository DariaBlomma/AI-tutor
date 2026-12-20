package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Раз в сутки удаляет аудиофайлы старше TTL (app.audio.orphan-ttl), на которые нет живых ссылок:
 * загружены в форме, но задание не сохранено (либо файл заменён до сохранения). Источники ссылок
 * — все бины AudioReferenceChecker, поэтому новый источник (student_work и т.п.) добавляется
 * своим проверщиком, без правки этой джобы.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AudioOrphanCleanupJob {

    private final AudioFileRepository audioFileRepository;
    private final AudioFileService audioFileService;
    private final AppConfig appConfig;
    private final List<AudioReferenceChecker> referenceCheckers;

    @Scheduled(cron = "${app.audio.cleanup-cron:0 0 4 * * *}")
    public void cleanupOrphans() {
        Instant cutoff = Instant.now().minus(appConfig.getAudio().getOrphanTtl());
        List<AudioFile> candidates = audioFileRepository.findByCreatedAtBefore(cutoff);
        if (candidates.isEmpty()) {
            return;
        }
        // Ссылки собираем одним запросом на источник, а не по одному на файл.
        Set<String> referenced = new HashSet<>();
        for (AudioReferenceChecker checker : referenceCheckers) {
            referenced.addAll(checker.findReferencedUrls());
        }
        int deleted = 0;
        for (AudioFile candidate : candidates) {
            if (referenced.contains(AudioFileUrls.url(candidate.getPublicId()))) {
                continue;
            }
            // Через прокси сервиса: своя транзакция и повторная проверка ссылок уже под блокировкой строки.
            if (audioFileService.deleteIfUnreferenced(candidate.getPublicId())) {
                deleted++;
            }
        }
        log.info("Очистка неиспользуемых аудиофайлов: кандидатов {}, удалено {}", candidates.size(), deleted);
    }
}
