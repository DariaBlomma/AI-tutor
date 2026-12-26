package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.enums.TranscriptionStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.audio.AudioTranscriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Очередь расшифровки: создание задачи с событием о запуске, захват исполнителем, учёт неудачных
 * попыток (повторы с задержкой, окончательный FAILED), возврат зависших задач и ручной повтор.
 */
@ExtendWith(MockitoExtension.class)
class TranscriptionJobServiceTest {

    private static final Long JOB_ID = 100L;

    @Mock
    private AudioTranscriptionRepository transcriptionRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private AppConfig appConfig;
    private TranscriptionJobService service;

    @BeforeEach
    void setUp() {
        appConfig = new AppConfig();
        AppConfig.Transcription config = appConfig.getTranscription();
        config.setUrl("https://provider.example/v1/audio/transcriptions");
        config.setApiKey("key");
        config.setModel("openai/whisper-large-v3");
        service = new TranscriptionJobService(transcriptionRepository, eventPublisher, appConfig);
    }

    // ---------- create ----------

    @Test
    void create_configured_savesPendingJobAndRequestsRun() {
        AudioFile recording = AudioFile.builder().id(5L).publicId(UUID.randomUUID()).build();
        when(transcriptionRepository.saveAndFlush(any(AudioTranscription.class))).thenAnswer(invocation -> {
            AudioTranscription job = invocation.getArgument(0);
            job.setId(JOB_ID);
            return job;
        });
        Instant before = Instant.now();

        AudioTranscription job = service.create(recording);

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.PENDING);
        assertThat(job.getAttempts()).isZero();
        assertThat(job.getNextAttemptAt()).isBetween(before, Instant.now());
        assertThat(job.getAudioFile()).isSameAs(recording);
        verify(eventPublisher).publishEvent(new TranscriptionRequested(JOB_ID));
    }

    @Test
    void create_notConfigured_returnsNullWithoutSaving() {
        appConfig.getTranscription().setApiKey(null);

        assertThat(service.create(AudioFile.builder().build())).isNull();
        verifyNoInteractions(transcriptionRepository, eventPublisher);
    }

    @Test
    void create_disabled_returnsNullWithoutSaving() {
        appConfig.getTranscription().setEnabled(false);

        assertThat(service.create(AudioFile.builder().build())).isNull();
        verifyNoInteractions(transcriptionRepository, eventPublisher);
    }

    // ---------- claim / результат ----------

    @Test
    void claim_repositoryHandsOverOneRow_true() {
        when(transcriptionRepository.claim(eq(JOB_ID), any(Instant.class))).thenReturn(1);

        assertThat(service.claim(JOB_ID)).isTrue();
    }

    @Test
    void claim_alreadyTaken_false() {
        when(transcriptionRepository.claim(eq(JOB_ID), any(Instant.class))).thenReturn(0);

        assertThat(service.claim(JOB_ID)).isFalse();
    }

    @Test
    void markReady_inProgress_storesTextAndFinishes() {
        AudioTranscription job = job(TranscriptionStatus.IN_PROGRESS, 1);
        job.setErrorMessage("прежняя ошибка");
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));

        service.markReady(JOB_ID, "Hello", "cloud-ru", "openai/whisper-large-v3");

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.READY);
        assertThat(job.getText()).isEqualTo("Hello");
        assertThat(job.getProvider()).isEqualTo("cloud-ru");
        assertThat(job.getModel()).isEqualTo("openai/whisper-large-v3");
        assertThat(job.getErrorMessage()).isNull();
        assertThat(job.getNextAttemptAt()).isNull();
        assertThat(job.getFinishedAt()).isNotNull();
        // Попытка, закончившаяся успехом, не увеличивает счётчик неудач.
        assertThat(job.getAttempts()).isEqualTo(1);
    }

    @Test
    void markReady_statusChangedMeanwhile_isIgnored() {
        AudioTranscription job = job(TranscriptionStatus.FAILED, 3);
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));

        service.markReady(JOB_ID, "Hello", "cloud-ru", "m");

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.FAILED);
        assertThat(job.getText()).isNull();
    }

    // ---------- неудачные попытки ----------

    @Test
    void markFailed_firstFailure_retriesInOneMinute() {
        AudioTranscription job = job(TranscriptionStatus.IN_PROGRESS, 0);
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));
        Instant before = Instant.now();

        service.markFailed(JOB_ID, "Провайдер недоступен (HTTP 503)");

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.PENDING);
        assertThat(job.getAttempts()).isEqualTo(1);
        assertThat(job.getNextAttemptAt()).isBetween(before.plus(Duration.ofMinutes(1)), Instant.now().plus(Duration.ofMinutes(1)));
        assertThat(job.getErrorMessage()).isEqualTo("Провайдер недоступен (HTTP 503)");
        assertThat(job.getFinishedAt()).isNull();
    }

    @Test
    void markFailed_secondFailure_retriesInFiveMinutes() {
        AudioTranscription job = job(TranscriptionStatus.IN_PROGRESS, 1);
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));
        Instant before = Instant.now();

        service.markFailed(JOB_ID, "Провайдер расшифровки перегружен (HTTP 429)");

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.PENDING);
        assertThat(job.getAttempts()).isEqualTo(2);
        assertThat(job.getNextAttemptAt()).isBetween(before.plus(Duration.ofMinutes(5)), Instant.now().plus(Duration.ofMinutes(5)));
    }

    @Test
    void markFailed_lastAttempt_marksFailedFinally() {
        AudioTranscription job = job(TranscriptionStatus.IN_PROGRESS, 2);
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));

        service.markFailed(JOB_ID, "Провайдер расшифровки недоступен (HTTP 503)");

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.FAILED);
        assertThat(job.getAttempts()).isEqualTo(3);
        assertThat(job.getNextAttemptAt()).isNull();
        assertThat(job.getFinishedAt()).isNotNull();
        assertThat(job.getErrorMessage()).isEqualTo("Провайдер расшифровки недоступен (HTTP 503)");
    }

    @Test
    void markFailed_statusChangedMeanwhile_isIgnored() {
        AudioTranscription job = job(TranscriptionStatus.READY, 0);
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));

        service.markFailed(JOB_ID, "ошибка");

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.READY);
        assertThat(job.getAttempts()).isZero();
    }

    // ---------- зависшие попытки ----------

    @Test
    void requeueStale_interruptedAttempt_countsAsFailure() {
        AudioTranscription job = job(TranscriptionStatus.IN_PROGRESS, 0);
        job.setStartedAt(Instant.now().minus(Duration.ofMinutes(11)));
        when(transcriptionRepository.findByStatusAndStartedAtBefore(eq(TranscriptionStatus.IN_PROGRESS), any(Instant.class)))
                .thenReturn(List.of(job));
        Instant before = Instant.now();

        service.requeueStale();

        ArgumentCaptor<Instant> startedBefore = ArgumentCaptor.forClass(Instant.class);
        verify(transcriptionRepository).findByStatusAndStartedAtBefore(eq(TranscriptionStatus.IN_PROGRESS), startedBefore.capture());
        // Порог зависания — app.transcription.stale-after (по умолчанию 10 минут).
        assertThat(Duration.between(startedBefore.getValue(), before)).isCloseTo(Duration.ofMinutes(10), Duration.ofSeconds(1));
        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.PENDING);
        assertThat(job.getAttempts()).isEqualTo(1);
        assertThat(job.getStartedAt()).isNull();
        assertThat(job.getErrorMessage()).isEqualTo(TranscriptionJobService.INTERRUPTED_MESSAGE);
    }

    @Test
    void requeueStale_attemptsExhausted_marksFailed() {
        AudioTranscription job = job(TranscriptionStatus.IN_PROGRESS, 2);
        job.setStartedAt(Instant.now().minus(Duration.ofHours(1)));
        when(transcriptionRepository.findByStatusAndStartedAtBefore(eq(TranscriptionStatus.IN_PROGRESS), any(Instant.class)))
                .thenReturn(List.of(job));

        service.requeueStale();

        assertThat(job.getStatus()).isEqualTo(TranscriptionStatus.FAILED);
        assertThat(job.getFinishedAt()).isNotNull();
    }

    @Test
    void findDueIds_delegatesWithNow() {
        when(transcriptionRepository.findDueIds(any(Instant.class))).thenReturn(List.of(7L, 9L));

        assertThat(service.findDueIds()).containsExactly(7L, 9L);
    }

    // ---------- ручной повтор ----------

    @Test
    void reset_failedTask_requeuesAndRequestsRun() {
        AudioTranscription job = job(TranscriptionStatus.FAILED, 3);
        job.setErrorMessage("Провайдер расшифровки недоступен (HTTP 503)");
        job.setFinishedAt(Instant.now());
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job));

        AudioTranscription reset = service.reset(JOB_ID);

        assertThat(reset.getStatus()).isEqualTo(TranscriptionStatus.PENDING);
        assertThat(reset.getAttempts()).isZero();
        assertThat(reset.getNextAttemptAt()).isNotNull();
        assertThat(reset.getFinishedAt()).isNull();
        assertThat(reset.getErrorMessage()).isNull();
        verify(eventPublisher).publishEvent(new TranscriptionRequested(JOB_ID));
    }

    @Test
    void reset_notFailed_isRejected() {
        for (TranscriptionStatus status : List.of(TranscriptionStatus.PENDING, TranscriptionStatus.IN_PROGRESS, TranscriptionStatus.READY)) {
            when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.of(job(status, 0)));

            assertThatThrownBy(() -> service.reset(JOB_ID)).isInstanceOf(ConflictException.class);
        }
        verifyNoInteractions(eventPublisher);
    }

    @Test
    void reset_missingTask_notFound() {
        when(transcriptionRepository.findById(JOB_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.reset(JOB_ID)).isInstanceOf(ResourceNotFoundException.class);
    }

    // ---------- helpers ----------

    private static AudioTranscription job(TranscriptionStatus status, int attempts) {
        return AudioTranscription.builder()
                .id(JOB_ID)
                .status(status)
                .attempts(attempts)
                .build();
    }
}
