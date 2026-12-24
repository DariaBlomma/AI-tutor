package com.aitutor.backend.services.image;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.entities.ImageFile;
import com.aitutor.backend.helpers.ImageFileUrls;
import com.aitutor.backend.repositories.image.ImageFileRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Раз в сутки удаляет картинки старше TTL (app.image.orphan-ttl), на которые нет живых ссылок:
 * загружены в форме, но задание не сохранено (либо файл заменён до сохранения). Источники ссылок
 * — все бины ImageReferenceChecker, как у аудио. Зеркалит AudioOrphanCleanupJob.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ImageOrphanCleanupJob {

    private final ImageFileRepository imageFileRepository;
    private final ImageFileService imageFileService;
    private final AppConfig appConfig;
    private final List<ImageReferenceChecker> referenceCheckers;

    @Scheduled(cron = "${app.image.cleanup-cron:0 30 4 * * *}")
    public void cleanupOrphans() {
        Instant cutoff = Instant.now().minus(appConfig.getImage().getOrphanTtl());
        List<ImageFile> candidates = imageFileRepository.findByCreatedAtBefore(cutoff);
        if (candidates.isEmpty()) {
            return;
        }
        // Ссылки собираем одним запросом на источник, а не по одному на файл.
        Set<String> referenced = new HashSet<>();
        for (ImageReferenceChecker checker : referenceCheckers) {
            referenced.addAll(checker.findReferencedUrls());
        }
        int deleted = 0;
        for (ImageFile candidate : candidates) {
            if (referenced.contains(ImageFileUrls.url(candidate.getPublicId()))) {
                continue;
            }
            // Через прокси сервиса: своя транзакция и повторная проверка ссылок уже под блокировкой строки.
            if (imageFileService.deleteIfUnreferenced(candidate.getPublicId())) {
                deleted++;
            }
        }
        log.info("Очистка неиспользуемых картинок: кандидатов {}, удалено {}", candidates.size(), deleted);
    }
}
