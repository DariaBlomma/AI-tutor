package com.aitutor.backend.services.transcription;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.enums.TranscriptionStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.audio.AudioTranscriptionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Состояние задач расшифровки в базе — очередь без брокера. Сам провайдер здесь не вызывается:
 * исполнителем является {@link TranscriptionWorker}, а запуск после commit — слушатель события
 * {@link TranscriptionRequested} в {@link TranscriptionDispatcher}.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class TranscriptionJobService {

    /** Задержки перед повтором после 1-й, 2-й и следующих неудачных попыток. */
    static final List<Duration> RETRY_BACKOFF = List.of(
            Duration.ofMinutes(1), Duration.ofMinutes(5), Duration.ofMinutes(15));
    /** Причина, записываемая зависшей задаче: попытка началась, но результата нет. */
    static final String INTERRUPTED_MESSAGE = "Попытка расшифровки прервана";

    private final AudioTranscriptionRepository transcriptionRepository;
    private final ApplicationEventPublisher eventPublisher;
    private final AppConfig appConfig;

    /**
     * Задача на новую запись — в транзакции сдачи работы. Фича выключена (нет адреса, ключа или
     * модели) — задачи нет, учитель увидит только плеер.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public AudioTranscription create(AudioFile recording) {
        if (!appConfig.getTranscription().configured()) {
            log.debug("Автоматическая расшифровка выключена: задача для файла {} не создаётся",
                    recording.getPublicId());
            return null;
        }
        AudioTranscription job = transcriptionRepository.saveAndFlush(AudioTranscription.builder()
                .audioFile(recording)
                .status(TranscriptionStatus.PENDING)
                .attempts(0)
                .nextAttemptAt(Instant.now())
                .build());
        eventPublisher.publishEvent(new TranscriptionRequested(job.getId()));
        return job;
    }

    /** Захват задачи исполнителем: true, если именно этот запуск перевёл PENDING → IN_PROGRESS. */
    @Transactional
    public boolean claim(Long jobId) {
        return transcriptionRepository.claim(jobId, Instant.now()) == 1;
    }

    @Transactional
    public void markReady(Long jobId, String text, String provider, String model) {
        transcriptionRepository.findById(jobId).ifPresent(job -> {
            if (job.getStatus() != TranscriptionStatus.IN_PROGRESS) {
                log.warn("Результат расшифровки отброшен: задача {} уже не выполняется ({})",
                        jobId, job.getStatus());
                return;
            }
            job.setStatus(TranscriptionStatus.READY);
            job.setText(text);
            job.setProvider(provider);
            job.setModel(model);
            job.setErrorMessage(null);
            job.setNextAttemptAt(null);
            job.setFinishedAt(Instant.now());
        });
    }

    /** Неудачная попытка: следующий запуск с задержкой, после максимума попыток — FAILED. */
    @Transactional
    public void markFailed(Long jobId, String errorMessage) {
        transcriptionRepository.findById(jobId).ifPresent(job -> {
            if (job.getStatus() != TranscriptionStatus.IN_PROGRESS) {
                log.warn("Сбой расшифровки проигнорирован: задача {} уже не выполняется ({})",
                        jobId, job.getStatus());
                return;
            }
            failAttempt(job, errorMessage, Instant.now());
        });
    }

    /** Зависшие попытки (взяты, но результата нет дольше stale-after) считаются неудачными и возвращаются в очередь. */
    @Transactional
    public void requeueStale() {
        Instant now = Instant.now();
        Instant startedBefore = now.minus(appConfig.getTranscription().getStaleAfter());
        for (AudioTranscription job
                : transcriptionRepository.findByStatusAndStartedAtBefore(TranscriptionStatus.IN_PROGRESS, startedBefore)) {
            log.warn("Зависшая задача расшифровки возвращена в очередь: jobId={}, attempts={}",
                    job.getId(), job.getAttempts());
            job.setStartedAt(null);
            failAttempt(job, INTERRUPTED_MESSAGE, now);
        }
    }

    /** Задачи, готовые к запуску прямо сейчас. */
    @Transactional(readOnly = true)
    public List<Long> findDueIds() {
        return transcriptionRepository.findDueIds(Instant.now());
    }

    /**
     * Ручной повтор после исчерпания автоматических попыток: счётчик с нуля, задачу можно брать сразу,
     * запуск — после commit. Задача не в FAILED не повторяется: готовый текст не перезаписывается,
     * ожидающая и выполняющаяся задача уже будет выполнена сама.
     */
    @Transactional
    public AudioTranscription reset(Long jobId) {
        AudioTranscription job = transcriptionRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Расшифровка не найдена: id=" + jobId));
        if (job.getStatus() != TranscriptionStatus.FAILED) {
            throw new ConflictException(switch (job.getStatus()) {
                case READY -> "Расшифровка уже готова";
                case IN_PROGRESS -> "Расшифровка уже выполняется";
                default -> "Расшифровка уже в очереди";
            });
        }
        job.setStatus(TranscriptionStatus.PENDING);
        job.setAttempts(0);
        job.setNextAttemptAt(Instant.now());
        job.setStartedAt(null);
        job.setFinishedAt(null);
        job.setErrorMessage(null);
        eventPublisher.publishEvent(new TranscriptionRequested(job.getId()));
        return job;
    }

    /** Учитывает неудачную попытку: либо повтор с задержкой, либо окончательный FAILED. */
    private void failAttempt(AudioTranscription job, String errorMessage, Instant now) {
        int attempts = job.getAttempts() + 1;
        job.setAttempts(attempts);
        job.setErrorMessage(errorMessage);
        if (attempts >= Math.max(1, appConfig.getTranscription().getMaxAttempts())) {
            job.setStatus(TranscriptionStatus.FAILED);
            job.setNextAttemptAt(null);
            job.setFinishedAt(now);
        } else {
            job.setStatus(TranscriptionStatus.PENDING);
            job.setNextAttemptAt(now.plus(RETRY_BACKOFF.get(Math.min(attempts - 1, RETRY_BACKOFF.size() - 1))));
        }
    }
}
