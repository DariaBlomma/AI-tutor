package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Настоящий HTTP-вызов к провайдеру (тот же RestClient и та же сборка multipart, что в бою)
 * против заглушки на localhost — без Spring-контекста и без сети. Охраняет classpath: первая
 * версия класса собирала части через MultipartBodyBuilder и падала с NoClassDefFoundError
 * (org/reactivestreams/Publisher), а тесты с HTTP-двойником этого увидеть не могли.
 */
class RestTranscriptionHttpCallTest {

    private static final String MODEL = "openai/whisper-large-v3";
    private static final String API_KEY = "test-key";

    @TempDir
    Path tempDir;

    /** Ответ заглушки: статус и тело; по умолчанию — успешный JSON только с text. */
    private final AtomicInteger responseStatus = new AtomicInteger(200);
    private final AtomicReference<String> responseBody = new AtomicReference<>("{\"text\":\"hello\"}");
    /** Последний запрос, полученный заглушкой. */
    private final AtomicReference<String> method = new AtomicReference<>();
    private final AtomicReference<String> path = new AtomicReference<>();
    private final AtomicReference<Headers> requestHeaders = new AtomicReference<>();
    private final AtomicReference<byte[]> requestBody = new AtomicReference<>();

    private HttpServer server;
    private RestTranscriptionHttpCall httpCall;
    private Path audio;

    @BeforeEach
    void setUp() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            method.set(exchange.getRequestMethod());
            path.set(exchange.getRequestURI().getPath());
            requestHeaders.set(exchange.getRequestHeaders());
            requestBody.set(exchange.getRequestBody().readAllBytes());
            byte[] response = responseBody.get().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(responseStatus.get(), response.length);
            try (OutputStream out = exchange.getResponseBody()) {
                out.write(response);
            }
        });
        server.start();

        AppConfig appConfig = new AppConfig();
        appConfig.getTranscription().setUrl(
                "http://127.0.0.1:" + server.getAddress().getPort() + "/v1/audio/transcriptions");
        appConfig.getTranscription().setApiKey(API_KEY);
        appConfig.getTranscription().setModel(MODEL);
        httpCall = new RestTranscriptionHttpCall(appConfig);

        // Все 256 значений байта — проверка, что двоичный файл уходит без искажений.
        byte[] content = new byte[2048];
        for (int i = 0; i < content.length; i++) {
            content[i] = (byte) i;
        }
        audio = Files.write(tempDir.resolve("recording.webm"), content);
    }

    @AfterEach
    void tearDown() {
        server.stop(0);
    }

    @Test
    void send_postsMultipartWithFileFieldsAndBearerKey() throws IOException {
        TranscriptionResponse response = httpCall.send(
                new TranscriptionRequest(audio, "audio/webm", "recording.webm", MODEL, true));

        assertThat(response).isEqualTo(new TranscriptionResponse(200, "{\"text\":\"hello\"}"));
        assertThat(method.get()).isEqualTo("POST");
        assertThat(path.get()).isEqualTo("/v1/audio/transcriptions");
        assertThat(requestHeaders.get().getFirst("Authorization")).isEqualTo("Bearer " + API_KEY);
        assertThat(requestHeaders.get().getFirst("Content-Type"))
                .startsWith("multipart/form-data;boundary=");

        byte[] sent = requestBody.get();
        String text = asLatin1(sent).replace("\r\n", "\n");
        // Файл — первой частью, с именем файла и типом содержимого.
        int filePart = text.indexOf("Content-Disposition: form-data; name=\"file\"; filename=\"recording.webm\"");
        int modelPart = text.indexOf("name=\"model\"");
        assertThat(filePart).isNotNegative();
        assertThat(modelPart).isGreaterThan(filePart);
        assertThat(text.substring(filePart, modelPart)).contains("Content-Type: audio/webm");
        assertThat(text)
                .containsPattern(textPart("model", MODEL))
                .containsPattern(textPart("language", "en"))
                .containsPattern(textPart("temperature", "0"))
                .containsPattern(textPart("response_format", "verbose_json"));
        // ISO-8859-1 отображает каждый байт в символ один к одному — сравнение побайтовое.
        // (В файле нет пары CR LF, нормализация окончаний строк его не меняет.)
        int fileBytesAt = text.indexOf(asLatin1(Files.readAllBytes(audio)));
        assertThat(fileBytesAt).isGreaterThan(filePart).isLessThan(modelPart);
    }

    @Test
    void send_withoutSegments_omitsResponseFormat() {
        httpCall.send(new TranscriptionRequest(audio, "audio/webm", "recording.webm", MODEL, false));

        String text = asLatin1(requestBody.get()).replace("\r\n", "\n");
        assertThat(text).doesNotContain("response_format").containsPattern(textPart("model", MODEL));
    }

    @Test
    void send_providerError_returnsStatusAndBodyInsteadOfThrowing() {
        responseStatus.set(400);
        responseBody.set("{\"error\":\"response_format is not supported\"}");

        TranscriptionResponse response = httpCall.send(
                new TranscriptionRequest(audio, "audio/webm", "recording.webm", MODEL, true));

        // 4xx провайдера — штатный исход: клиент решает, повторить ли запрос без verbose_json.
        assertThat(response)
                .isEqualTo(new TranscriptionResponse(400, "{\"error\":\"response_format is not supported\"}"));
        assertThat(response.success()).isFalse();
    }

    @Test
    void send_providerUnreachable_throwsTranscriptionException() throws IOException {
        int closedPort;
        try (ServerSocket socket = new ServerSocket(0)) {
            closedPort = socket.getLocalPort();
        }
        AppConfig appConfig = new AppConfig();
        appConfig.getTranscription().setUrl("http://127.0.0.1:" + closedPort + "/v1/audio/transcriptions");
        appConfig.getTranscription().setApiKey(API_KEY);
        RestTranscriptionHttpCall call = new RestTranscriptionHttpCall(appConfig);

        assertThatThrownBy(() -> call.send(
                new TranscriptionRequest(audio, "audio/webm", "recording.webm", MODEL, true)))
                .isInstanceOf(TranscriptionException.class)
                .hasMessage("Провайдер расшифровки недоступен или не ответил вовремя");
    }

    private static String asLatin1(byte[] bytes) {
        return new String(bytes, StandardCharsets.ISO_8859_1);
    }

    /** Текстовая часть multipart: у части бывает несколько заголовков (Content-Type, Content-Length), важны имя и значение. */
    private static String textPart(String name, String value) {
        return "name=\"" + name + "\"(?:\\n[^\\n]+)*\\n\\n" + Pattern.quote(value) + "\\n";
    }
}
