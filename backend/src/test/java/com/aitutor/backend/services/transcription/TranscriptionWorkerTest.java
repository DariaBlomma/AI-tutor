package com.aitutor.backend.services.transcription;

import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.enums.TranscriptionStatus;
import com.aitutor.backend.repositories.audio.AudioTranscriptionRepository;
import com.aitutor.backend.services.audio.AudioFileService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.file.Path;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Исполнитель одной задачи: захват → провайдер → запись результата. Потеря захвата ничего не
 * делает; сбой провайдера превращается в markFailed с безопасным сообщением, внутренняя ошибка —
 * в общую формулировку без деталей.
 */
@ExtendWith(MockitoExtension.class)
class TranscriptionWorkerTest {

    private static final Long JOB_ID = 100L;
    private static final Path AUDIO = Path.of("/data/recording.webm");

    @Mock
    private TranscriptionJobService jobService;
    @Mock
    private AudioTranscriptionRepository transcriptionRepository;
    @Mock
    private AudioFileService audioFileService;
    @Mock
    private TranscriptionClient client;

    private TranscriptionWorker worker;
    private AudioFile audioFile;

    @BeforeEach
    void setUp() {
        worker = new TranscriptionWorker(jobService, transcriptionRepository, audioFileService, client);
        audioFile = AudioFile.builder()
                .id(5L)
                .publicId(UUID.randomUUID())
                .mimeType("audio/webm")
                .storageFilename("recording.webm")
                .build();
    }

    @Test
    void process_happyPath_claimsCallsProviderAndMarksReady() {
        when(jobService.claim(JOB_ID)).thenReturn(true);
        when(transcriptionRepository.findWithFileById(JOB_ID)).thenReturn(Optional.of(job()));
        when(audioFileService.existingPath(audioFile)).thenReturn(AUDIO);
        when(client.transcribe(AUDIO, "audio/webm", "recording.webm"))
                .thenReturn(new TranscriptionResult("Hello", "cloud-ru", "openai/whisper-large-v3"));

        worker.process(JOB_ID);

        verify(jobService).markReady(JOB_ID, "Hello", "cloud-ru", "openai/whisper-large-v3");
        verify(jobService, never()).markFailed(anyLong(), anyString());
    }

    @Test
    void process_claimLost_doesNothing() {
        when(jobService.claim(JOB_ID)).thenReturn(false);

        worker.process(JOB_ID);

        verifyNoInteractions(transcriptionRepository, audioFileService, client);
    }

    @Test
    void process_providerFailure_marksFailedWithSafeMessage() {
        when(jobService.claim(JOB_ID)).thenReturn(true);
        when(transcriptionRepository.findWithFileById(JOB_ID)).thenReturn(Optional.of(job()));
        when(audioFileService.existingPath(audioFile)).thenReturn(AUDIO);
        when(client.transcribe(AUDIO, "audio/webm", "recording.webm"))
                .thenThrow(new TranscriptionException("Провайдер расшифровки недоступен (HTTP 503)"));

        worker.process(JOB_ID);

        verify(jobService).markFailed(JOB_ID, "Провайдер расшифровки недоступен (HTTP 503)");
        verify(jobService, never()).markReady(anyLong(), anyString(), anyString(), anyString());
    }

    @Test
    void process_unexpectedFailure_marksFailedWithGenericMessage() {
        when(jobService.claim(JOB_ID)).thenReturn(true);
        when(transcriptionRepository.findWithFileById(JOB_ID)).thenReturn(Optional.of(job()));
        when(audioFileService.existingPath(audioFile)).thenThrow(new IllegalStateException("disk /data/… is gone"));

        worker.process(JOB_ID);

        // Внутренние детали (пути, стеки) в базу и учителю не попадают.
        verify(jobService).markFailed(JOB_ID, "Внутренняя ошибка расшифровки");
        verifyNoInteractions(client);
    }

    @Test
    void process_linkageError_marksFailedInsteadOfKillingTheThread() {
        // Так падала первая версия HTTP-вызова: NoClassDefFoundError проскакивал мимо catch (RuntimeException),
        // поток исполнителя погибал, а задача до страховочного опроса висела в IN_PROGRESS без причины.
        when(jobService.claim(JOB_ID)).thenReturn(true);
        when(transcriptionRepository.findWithFileById(JOB_ID)).thenReturn(Optional.of(job()));
        when(audioFileService.existingPath(audioFile)).thenReturn(AUDIO);
        when(client.transcribe(AUDIO, "audio/webm", "recording.webm"))
                .thenThrow(new NoClassDefFoundError("org/reactivestreams/Publisher"));

        assertThatCode(() -> worker.process(JOB_ID)).doesNotThrowAnyException();

        verify(jobService).markFailed(JOB_ID, "Внутренняя ошибка расшифровки");
        verify(jobService, never()).markReady(anyLong(), anyString(), anyString(), anyString());
    }

    @Test
    void process_longFailureMessage_isTruncated() {
        when(jobService.claim(JOB_ID)).thenReturn(true);
        when(transcriptionRepository.findWithFileById(JOB_ID)).thenReturn(Optional.of(job()));
        when(audioFileService.existingPath(audioFile)).thenReturn(AUDIO);
        when(client.transcribe(AUDIO, "audio/webm", "recording.webm"))
                .thenThrow(new TranscriptionException("x".repeat(400)));

        worker.process(JOB_ID);

        String expected = "x".repeat(TranscriptionWorker.MAX_ERROR_MESSAGE_LENGTH);
        verify(jobService).markFailed(JOB_ID, expected);
        assertThat(expected).hasSize(255);
    }

    private AudioTranscription job() {
        return AudioTranscription.builder()
                .id(JOB_ID)
                .status(TranscriptionStatus.IN_PROGRESS)
                .attempts(0)
                .audioFile(audioFile)
                .build();
    }
}
