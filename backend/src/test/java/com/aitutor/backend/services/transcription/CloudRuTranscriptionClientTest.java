package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Клиент Cloud.ru: запрос с таймингами и повтор без них на 400, разбор ответа (сегменты,
 * только text, простой текст), безопасные сообщения об ошибках по статусу. Сеть заменена
 * заглушкой TranscriptionHttpCall.
 */
@ExtendWith(MockitoExtension.class)
class CloudRuTranscriptionClientTest {

    @Mock
    private TranscriptionHttpCall httpCall;

    private CloudRuTranscriptionClient client;

    @BeforeEach
    void setUp() {
        AppConfig appConfig = new AppConfig();
        appConfig.getTranscription().setModel("openai/whisper-large-v3");
        client = new CloudRuTranscriptionClient(httpCall, appConfig, new ObjectMapper());
    }

    // ---------- transcribe ----------

    @Test
    void transcribe_segmentsAreSplitIntoParagraphsByPauses() {
        when(httpCall.send(any())).thenReturn(new TranscriptionResponse(200, """
                {"duration":16.0,"language":"en","text":" .","segments":[
                  {"id":0,"start":0.0,"end":2.0,"text":" Hello. "},
                  {"id":1,"start":2.3,"end":4.0,"text":"My name is Ann."},
                  {"id":2,"start":12.0,"end":14.0,"text":"I am fifteen."},
                  {"id":3,"start":14.2,"end":16.0,"text":" "}
                ]}
                """));

        TranscriptionResult result = client.transcribe(Path.of("/data/x.webm"), "audio/webm", "x.webm");

        assertThat(result.text()).isEqualTo("Hello. My name is Ann.\n\nI am fifteen.");
        assertThat(result.provider()).isEqualTo("cloud-ru");
        assertThat(result.model()).isEqualTo("openai/whisper-large-v3");
        ArgumentCaptor<TranscriptionRequest> request = ArgumentCaptor.forClass(TranscriptionRequest.class);
        verify(httpCall).send(request.capture());
        assertThat(request.getValue().withSegments()).isTrue();
        assertThat(request.getValue().file()).isEqualTo(Path.of("/data/x.webm"));
        assertThat(request.getValue().mimeType()).isEqualTo("audio/webm");
    }

    @Test
    void transcribe_badRequestOnSegments_retriesWithoutSegments() {
        when(httpCall.send(any()))
                .thenReturn(new TranscriptionResponse(400, ""))
                .thenReturn(new TranscriptionResponse(200, "{\"text\":\"Hello world\"}"));

        TranscriptionResult result = client.transcribe(Path.of("/data/x.ogg"), "audio/ogg", "x.ogg");

        assertThat(result.text()).isEqualTo("Hello world");
        ArgumentCaptor<TranscriptionRequest> request = ArgumentCaptor.forClass(TranscriptionRequest.class);
        verify(httpCall, times(2)).send(request.capture());
        assertThat(request.getAllValues()).extracting(TranscriptionRequest::withSegments).containsExactly(true, false);
    }

    @Test
    void transcribe_providerError_throwsWithSafeMessage() {
        when(httpCall.send(any())).thenReturn(new TranscriptionResponse(503, "<html>secret internals</html>"));

        assertThatThrownBy(() -> client.transcribe(Path.of("/data/x.webm"), "audio/webm", "x.webm"))
                .isInstanceOf(TranscriptionException.class)
                .hasMessage("Провайдер расшифровки недоступен (HTTP 503)");
    }

    // ---------- paragraphs ----------

    @Test
    void paragraphs_textOnlyJson_returnsText() {
        assertThat(client.paragraphs("{\"text\":\"Hello\",\"usage\":{\"type\":\"duration\",\"seconds\":8}}"))
                .isEqualTo("Hello");
    }

    @Test
    void paragraphs_plainTextBody_isNormalized() {
        assertThat(client.paragraphs("  Hello\n\nWorld  ")).isEqualTo("Hello\n\nWorld");
    }

    @Test
    void paragraphs_segmentsWithoutUsableText_fallBackToText() {
        assertThat(client.paragraphs("{\"text\":\"\",\"segments\":[{\"start\":0,\"end\":8,\"text\":\" .\"}]}"))
                .isEqualTo(".");
    }

    @Test
    void paragraphs_emptyOrNullBody_returnsEmptyString() {
        assertThat(client.paragraphs(null)).isEmpty();
        assertThat(client.paragraphs("")).isEmpty();
        assertThat(client.paragraphs("{\"text\":\"\"}")).isEmpty();
    }

    // ---------- messageFor ----------

    @Test
    void messageFor_mapsStatusToUserSafeReason() {
        assertThat(CloudRuTranscriptionClient.messageFor(401)).contains("ключ").contains("401");
        assertThat(CloudRuTranscriptionClient.messageFor(404)).contains("модель");
        assertThat(CloudRuTranscriptionClient.messageFor(429)).contains("перегружен");
        assertThat(CloudRuTranscriptionClient.messageFor(500)).contains("HTTP 500");
        assertThat(CloudRuTranscriptionClient.messageFor(418)).contains("HTTP 418");
    }

    @Test
    void transcribe_firstRequestSucceeds_isNotRepeated() {
        when(httpCall.send(any())).thenReturn(new TranscriptionResponse(200, "{\"text\":\"Hi\"}"));

        client.transcribe(Path.of("/data/x.webm"), "audio/webm", "x.webm");

        verify(httpCall, times(1)).send(any());
    }
}
