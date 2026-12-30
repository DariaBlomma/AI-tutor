package com.aitutor.backend.configs;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@Data
@Component
@ConfigurationProperties(prefix = "app")
public class AppConfig {
    private String frontendBaseUrl;
    /**
     * Дополнительные origins для CORS, через запятую (env CORS_ALLOWED_ORIGINS).
     * Фронт на том же funnel-адресе формально same-origin, но бэкенд видит http
     * (TLS терминируется в Funnel до nginx) и считает запрос кросс-доменным —
     * поэтому origin ts.net-адреса нужно перечислить явно. Проверка идёт по
     * строке заголовка Origin, так что Host/схема upstream'а роли не играют.
     */
    private String corsAllowedOrigins;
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

    /** Загруженные аудиофайлы — app.audio.* (каталог на диске, сроки жизни файлов). */
    @Data
    public static class Audio {
        /** Каталог хранения; прод-контейнер: bind-mount ${AUDIO_HOST_DIR}:/data/audio. */
        private String storagePath = "./audio-data";
        /** Сколько живёт файл, на который никто не ссылается (загружен, но задание не сохранён). */
        private Duration orphanTtl = Duration.ofHours(2);
        /**
         * Минимальный срок хранения записи ответа ученика после проверки работы: ежемесячная очистка
         * удаляет записи, проверенные раньше этого срока (чтобы ученик успел посмотреть результат с аудио).
         */
        private Duration recordingRetention = Duration.ofDays(7);
    }

    private final Audio audio = new Audio();

    /**
     * Автоматическая расшифровка записей учеников — app.transcription.*: провайдер в формате
     * OpenAI /audio/transcriptions. Адрес, ключ и модель приходят из окружения
     * (TRANSCRIPTION_URL, CLOUD_RU_API_KEY, TRANSCRIPTION_MODEL); без любого из них фича выключена.
     */
    @Data
    public static class Transcription {
        private boolean enabled = true;
        private String url;
        /** Секрет: не логируется и не попадает в ответы API. */
        private String apiKey;
        private String model;
        /** Язык ответов ученика: задания устной части — на английском. */
        private String language = "en";
        private Duration connectTimeout = Duration.ofSeconds(10);
        /** Провайдер распознаёт минуты аудио за секунды; запас — на очередь у самого провайдера. */
        private Duration readTimeout = Duration.ofSeconds(120);
        /** Всего попыток на одну запись; дальше задача остаётся в FAILED до ручного повтора. */
        private int maxAttempts = 3;
        /** Попытка без результата дольше этого срока считается зависшей (рестарт контейнера). */
        private Duration staleAfter = Duration.ofMinutes(10);

        /** Фича готова к работе: включена и настроена полностью (адрес, ключ, модель). */
        public boolean configured() {
            return enabled && missingVariables().isEmpty();
        }

        /**
         * Переменные окружения, без которых фича выключена, — для подсказки в логе при старте.
         * Значений здесь нет: ключ представлен только именем переменной.
         */
        public List<String> missingVariables() {
            List<String> missing = new ArrayList<>();
            if (!hasText(url)) missing.add("TRANSCRIPTION_URL");
            if (!hasText(apiKey)) missing.add("CLOUD_RU_API_KEY");
            if (!hasText(model)) missing.add("TRANSCRIPTION_MODEL");
            return missing;
        }

        private static boolean hasText(String value) {
            return value != null && !value.isBlank();
        }
    }

    private final Transcription transcription = new Transcription();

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