package com.aitutor.backend.configs;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;

@Data
@Component
@ConfigurationProperties(prefix = "app")
public class AppConfig {
    private String frontendBaseUrl;
    private int passwordResetTtlMinutes = 30;
    private int rateLimitMaxRequestsPerHour = 3;
    private String mailFrom;

    /** Тексты писем — настраиваются через app.mail.* (см. application-*.yaml), чтобы не править код при ребрендинге. */
    @Data
    public static class Mail {
        private String fromName = "AI Tutor Platform";
        private String passwordResetSubject = "Восстановление пароля в AI Tutor Platform";
    }

    private final Mail mail = new Mail();

    /** Загруженные аудиофайлы — app.audio.* (каталог на диске, срок жизни неиспользуемых файлов). */
    @Data
    public static class Audio {
        /** Каталог хранения; прод-контейнер: bind-mount ${AUDIO_HOST_DIR}:/data/audio. */
        private String storagePath = "./audio-data";
        /** Сколько живёт файл, на который никто не ссылается (загружен, но задание не сохранено). */
        private Duration orphanTtl = Duration.ofHours(2);
    }

    private final Audio audio = new Audio();

    /** Загруженные картинки (материал заданий) — app.image.*, по аналогии с аудио. */
    @Data
    public static class Image {
        /** Каталог хранения; прод-контейнер: bind-mount ${IMAGE_HOST_DIR}:/data/images. */
        private String storagePath = "./image-data";
        /** Сколько живёт файл, на который никто не ссылается (загружен, но задание не сохранено). */
        private Duration orphanTtl = Duration.ofHours(2);
    }

    private final Image image = new Image();
}