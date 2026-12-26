package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.core.io.FileSystemResource;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * HTTP-вызов к провайдеру в формате OpenAI /audio/transcriptions: multipart с файлом, моделью
 * и языком, авторизация Bearer-ключом из окружения. Файл передаётся ресурсом с диска; тело
 * запроса буферизуется фабрикой целиком — записи длятся минуты, это единицы МБ. Ошибки не бросает,
 * а возвращает статусом и телом: у провайдера тело ошибки бывает пустым, решение принимает клиент.
 */
@Component
public class RestTranscriptionHttpCall implements TranscriptionHttpCall {

    private final RestClient restClient;
    private final AppConfig appConfig;

    public RestTranscriptionHttpCall(AppConfig appConfig) {
        this.appConfig = appConfig;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        // Таймауты обязательны: зависший запрос навечно занял бы единственный поток исполнителя.
        factory.setConnectTimeout(appConfig.getTranscription().getConnectTimeout());
        factory.setReadTimeout(appConfig.getTranscription().getReadTimeout());
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    @Override
    public TranscriptionResponse send(TranscriptionRequest request) {
        AppConfig.Transcription config = appConfig.getTranscription();
        // Части multipart собираются вручную, без MultipartBodyBuilder: его сигнатуры ссылаются на
        // org.reactivestreams.Publisher, которого нет в classpath без WebFlux/Reactor, — первый вызов
        // падал с NoClassDefFoundError (это Error, а не Exception), и воркер не мог записать сбой в задачу.
        HttpHeaders fileHeaders = new HttpHeaders();
        fileHeaders.setContentType(MediaType.parseMediaType(request.mimeType()));
        fileHeaders.setContentDispositionFormData("file", request.fileName());
        MultiValueMap<String, HttpEntity<?>> parts = new LinkedMultiValueMap<>();
        parts.add("file", new HttpEntity<>(new FileSystemResource(request.file()), fileHeaders));
        parts.add("model", new HttpEntity<>(request.model()));
        parts.add("language", new HttpEntity<>(config.getLanguage()));
        parts.add("temperature", new HttpEntity<>("0"));
        if (request.withSegments()) {
            parts.add("response_format", new HttpEntity<>("verbose_json"));
        }
        try {
            ResponseEntity<String> response = restClient.post()
                    .uri(config.getUrl())
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + config.getApiKey())
                    .body(parts)
                    .retrieve()
                    .toEntity(String.class);
            return new TranscriptionResponse(response.getStatusCode().value(), response.getBody());
        } catch (RestClientResponseException e) {
            // 4xx/5xx провайдера — штатный исход для клиента: он решает, повторять ли запрос.
            return new TranscriptionResponse(e.getStatusCode().value(), e.getResponseBodyAsString());
        } catch (ResourceAccessException e) {
            throw new TranscriptionException("Провайдер расшифровки недоступен или не ответил вовремя", e);
        }
    }
}
