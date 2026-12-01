package com.aitutor.backend.services.audio;

import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.helpers.AudioMimeDetector;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.time.Duration;
import java.util.Arrays;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Стриминг аудио Google Диска: файл качается серверно (без CORS и attachment-ограничений
 * браузера) и отдаётся плееру inline с поддержкой Range. Тела файлов кэшируются по fileId —
 * preload="metadata" и перемотка порождают много Range-запросов, перекачивать файл на каждый нельзя.
 */
@Service
@Slf4j
public class AudioStreamService {

    private static final String DRIVE_UC_URL = "https://drive.google.com/uc?export=download&confirm=t&id=";
    private static final String DRIVE_USERCONTENT_URL = "https://drive.usercontent.google.com/download?export=download&confirm=t&id=";
    private static final Pattern FILE_ID_PATTERN = Pattern.compile("^[A-Za-z0-9_-]{5,120}$");

    private static final int MAX_CACHE_ENTRIES = 32;
    private static final long MAX_CACHE_BYTES = 256L * 1024 * 1024;

    // Таймауты обязательны: без них зависший запрос к Google навечно заблокирует /audio/stream.
    private final RestClient restClient = createRestClient();

    private static RestClient createRestClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(30));
        return RestClient.builder().requestFactory(factory).build();
    }

    /** Закэшированный файл: байты + MIME, определённый по magic bytes. */
    private record CachedAudio(byte[] bytes, String mimeType) {
    }

    /** LRU-кэш по fileId (access-order); вытеснение по числу записей и суммарному объёму. */
    private final Map<String, CachedAudio> cache = new LinkedHashMap<>(MAX_CACHE_ENTRIES, 0.75f, true);
    private long cacheBytes = 0;

    /** Полный ответ для плеера: тело файла целиком (200) или срез по Range (206). */
    public ResponseEntity<byte[]> getStream(String fileId, String rangeHeader) {
        CachedAudio audio = getAudio(fileId);
        return buildResponse(audio, rangeHeader);
    }

    /** Байты аудио с Google Диска (кэш по fileId); закрытый/битый файл -> 404. */
    private CachedAudio getAudio(String fileId) {
        if (fileId == null || !FILE_ID_PATTERN.matcher(fileId).matches()) {
            throw new InvalidRequestException("Некорректный fileId: ожидается идентификатор файла Google Диска");
        }

        CachedAudio cached = cacheGet(fileId);
        if (cached != null) {
            return cached;
        }

        byte[] body = fetchFromDrive(DRIVE_UC_URL + fileId);
        if (AudioMimeDetector.looksLikeHtml(body)) {
            // Confirm-страница Google для больших файлов — пробуем прямой endpoint usercontent.
            body = fetchFromDrive(DRIVE_USERCONTENT_URL + fileId);
        }
        if (AudioMimeDetector.looksLikeHtml(body) || body.length == 0) {
            throw new ResourceNotFoundException("Файл Google Диска не найден или недоступен: " + fileId);
        }

        CachedAudio audio = new CachedAudio(body, AudioMimeDetector.detect(body));
        cachePut(fileId, audio);
        return audio;
    }

    /**
     * Скачивание файла с Google Диска. HTML-ответ и 4xx от Google (нет доступа/файл удалён)
     * считаются отсутствием файла (null); сетевые сбои пробрасываются (500 -> onError у плеера).
     */
    private byte[] fetchFromDrive(String url) {
        try {
            ResponseEntity<byte[]> response = restClient.get().uri(url)
                    // Без User-Agent Google отдаёт заглушку вместо файла.
                    .header(HttpHeaders.USER_AGENT, "Mozilla/5.0")
                    .retrieve()
                    .toEntity(byte[].class);
            String contentType = response.getHeaders().getFirst(HttpHeaders.CONTENT_TYPE);
            if (contentType != null && contentType.toLowerCase(Locale.ROOT).startsWith("text/html")) {
                return null;
            }
            return response.getBody();
        } catch (RestClientResponseException e) {
            log.debug("Google Диск вернул {} для {}", e.getStatusCode(), url);
            return null;
        } catch (RestClientException e) {
            log.warn("Сетевая ошибка при обращении к Google Диску ({}): {}", url, e.getMessage());
            throw e;
        }
    }

    /** Ответ с корректными заголовками стриминга: inline (не attachment!) + Accept-Ranges + срезы. */
    private ResponseEntity<byte[]> buildResponse(CachedAudio audio, String rangeHeader) {
        byte[] bytes = audio.bytes();
        long total = bytes.length;
        MediaType type = MediaType.parseMediaType(audio.mimeType());

        HttpRange range = null;
        if (rangeHeader != null && !rangeHeader.isBlank()) {
            try {
                // HttpRange корректно разбирает и suffix-форму bytes=-N; медио-плееры шлют одиночный диапазон.
                List<HttpRange> ranges = HttpRange.parseRanges(rangeHeader);
                if (!ranges.isEmpty()) {
                    range = ranges.get(0);
                }
            } catch (IllegalArgumentException e) {
                range = null; // битый Range -> отдаём файл целиком
            }
        }

        if (range == null) {
            return ResponseEntity.ok()
                    .contentType(type)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                    .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                    .contentLength(total)
                    .body(bytes);
        }

        long start = range.getRangeStart(total);
        long end = range.getRangeEnd(total);
        if (start >= total) {
            return ResponseEntity.status(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                    .header(HttpHeaders.CONTENT_RANGE, "bytes */" + total)
                    .build();
        }
        end = Math.min(end, total - 1);
        byte[] slice = Arrays.copyOfRange(bytes, (int) start, (int) end + 1);
        return ResponseEntity.status(HttpStatus.PARTIAL_CONTENT)
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + total)
                .contentLength(slice.length)
                .body(slice);
    }

    private synchronized CachedAudio cacheGet(String fileId) {
        return cache.get(fileId);
    }

    private synchronized void cachePut(String fileId, CachedAudio audio) {
        cacheBytes += audio.bytes().length;
        cache.put(fileId, audio);
        Iterator<Map.Entry<String, CachedAudio>> it = cache.entrySet().iterator();
        while ((cache.size() > MAX_CACHE_ENTRIES || cacheBytes > MAX_CACHE_BYTES) && it.hasNext()) {
            cacheBytes -= it.next().getValue().bytes().length;
            it.remove();
        }
    }
}
