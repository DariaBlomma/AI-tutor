package com.aitutor.backend.services.transcription;

import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.repositories.audio.AudioTranscriptionRepository;
import com.aitutor.backend.services.audio.AudioFileService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;

/**
 * Одна задача расшифровки: захват → провайдер → результат. Вызов провайдера идёт вне транзакции
 * (он занимает секунды, держать соединение с базой всё это время нельзя), поэтому каждое
 * изменение состояния — отдельная короткая транзакция в {@link TranscriptionJobService}.
 * Сбой провайдера не бросается наружу, а записывается в задачу: очередь сама решает, повторять ли.
 * Ошибки компоновки classpath (LinkageError) записываются туда же: это Error, и выпущенный наружу
 * он убивал единственный поток исполнителя, а задача без причины висела в IN_PROGRESS до
 * страховочного опроса.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class TranscriptionWorker {

    /** Граница для audio_transcriptions.error_message: причины и так короткие. */
    static final int MAX_ERROR_MESSAGE_LENGTH = 255;

    private final TranscriptionJobService jobService;
    private final AudioTranscriptionRepository transcriptionRepository;
    private final AudioFileService audioFileService;
    private final TranscriptionClient client;

    public void process(Long jobId) {
        if (!jobService.claim(jobId)) {
            return; // задачу уже взял другой запуск либо её статус изменился
        }
        AudioTranscription job = transcriptionRepository.findWithFileById(jobId).orElse(null);
        if (job == null) {
            return;
        }
        AudioFile audioFile = job.getAudioFile();
        Instant startedAt = Instant.now();
        try {
            Path audio = audioFileService.existingPath(audioFile);
            TranscriptionResult result = client.transcribe(audio, audioFile.getMimeType(),
                    audioFile.getStorageFilename());
            jobService.markReady(jobId, result.text(), result.provider(), result.model());
            log.info("Расшифровка записи готова: jobId={}, audioFile={}, ms={}",
                    jobId, audioFile.getPublicId(), Duration.between(startedAt, Instant.now()).toMillis());
        } catch (RuntimeException | LinkageError e) {
            // Внутренняя причина — только в лог; в базу и учителю — короткая безопасная формулировка.
            // Ошибки самой виртуальной машины (OOM, StackOverflow) по-прежнему уходят наружу.
            String reason = e instanceof TranscriptionException ? e.getMessage() : "Внутренняя ошибка расшифровки";
            log.warn("Сбой расшифровки записи: jobId={}, audioFile={}, причина: {}",
                    jobId, audioFile.getPublicId(), e.toString());
            jobService.markFailed(jobId, truncate(reason));
        }
    }

    private static String truncate(String message) {
        if (message == null) {
            return "Неизвестная ошибка расшифровки";
        }
        return message.length() > MAX_ERROR_MESSAGE_LENGTH
                ? message.substring(0, MAX_ERROR_MESSAGE_LENGTH) : message;
    }
}
