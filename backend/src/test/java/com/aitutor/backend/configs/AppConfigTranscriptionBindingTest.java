package com.aitutor.backend.configs;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Bindable;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.MapConfigurationPropertySource;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Привязка app.transcription.* без контекста Spring (только Binder): без адреса, ключа или модели
 * фича тихо выключается — записи не расшифровываются, поэтому список недостающих переменных
 * должен быть точным.
 */
class AppConfigTranscriptionBindingTest {

    private static AppConfig bind(Map<String, Object> properties) {
        return new Binder(new MapConfigurationPropertySource(properties))
                .bind("app", Bindable.of(AppConfig.class))
                .get();
    }

    @Test
    void bindsTranscriptionSettingsAndTurnsTheFeatureOn() {
        Map<String, Object> properties = new HashMap<>();
        properties.put("app.transcription.enabled", "true");
        properties.put("app.transcription.url", "https://example.test/v1/audio/transcriptions");
        properties.put("app.transcription.api-key", "secret-value");
        properties.put("app.transcription.model", "openai/whisper-large-v3");
        properties.put("app.transcription.language", "en");
        properties.put("app.transcription.connect-timeout", "10s");
        properties.put("app.transcription.read-timeout", "120s");
        properties.put("app.transcription.max-attempts", "3");
        properties.put("app.transcription.stale-after", "10m");

        AppConfig.Transcription transcription = bind(properties).getTranscription();

        assertThat(transcription.configured()).isTrue();
        assertThat(transcription.missingVariables()).isEmpty();
        assertThat(transcription.getUrl()).isEqualTo("https://example.test/v1/audio/transcriptions");
        assertThat(transcription.getApiKey()).isEqualTo("secret-value");
        assertThat(transcription.getModel()).isEqualTo("openai/whisper-large-v3");
        assertThat(transcription.getLanguage()).isEqualTo("en");
        assertThat(transcription.getConnectTimeout()).isEqualTo(Duration.ofSeconds(10));
        assertThat(transcription.getReadTimeout()).isEqualTo(Duration.ofSeconds(120));
        assertThat(transcription.getMaxAttempts()).isEqualTo(3);
        assertThat(transcription.getStaleAfter()).isEqualTo(Duration.ofMinutes(10));
    }

    @Test
    void namesEveryVariableTheEnvironmentDidNotProvide() {
        AppConfig.Transcription transcription = bind(Map.of(
                "app.transcription.url", "",
                "app.transcription.api-key", "",
                "app.transcription.model", ""
        )).getTranscription();

        assertThat(transcription.configured()).isFalse();
        assertThat(transcription.missingVariables())
                .containsExactly("TRANSCRIPTION_URL", "CLOUD_RU_API_KEY", "TRANSCRIPTION_MODEL");
    }

    @Test
    void namesOnlyTheMissingPartOfTheSettings() {
        AppConfig.Transcription transcription = bind(Map.of(
                "app.transcription.url", "https://example.test/v1/audio/transcriptions",
                "app.transcription.model", "openai/whisper-large-v3"
        )).getTranscription();

        assertThat(transcription.configured()).isFalse();
        assertThat(transcription.missingVariables()).containsExactly("CLOUD_RU_API_KEY");
    }

    @Test
    void defaultsLeaveTheFeatureOff() {
        // Binder возвращает значение, только если найдено хоть одно свойство префикса.
        AppConfig.Transcription transcription = bind(Map.of("app.frontend-base-url", "https://example.test"))
                .getTranscription();

        assertThat(transcription.configured()).isFalse();
        assertThat(transcription.missingVariables())
                .containsExactly("TRANSCRIPTION_URL", "CLOUD_RU_API_KEY", "TRANSCRIPTION_MODEL");
    }

    @Test
    void disabledFlagTurnsTheFeatureOffEvenWithEveryVariable() {
        AppConfig.Transcription transcription = bind(Map.of(
                "app.transcription.enabled", "false",
                "app.transcription.url", "https://example.test/v1/audio/transcriptions",
                "app.transcription.api-key", "secret-value",
                "app.transcription.model", "openai/whisper-large-v3"
        )).getTranscription();

        assertThat(transcription.configured()).isFalse();
        assertThat(transcription.missingVariables()).isEmpty();
    }
}
