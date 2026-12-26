package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.dto.speaking.AudioTranscriptionDto;
import com.aitutor.backend.dto.speaking.WorkRecordingDto;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.enums.TranscriptionStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import com.aitutor.backend.repositories.audio.AudioTranscriptionRepository;
import com.aitutor.backend.services.transcription.TranscriptionJobService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Запись устного ответа работы: приём при сдаче, чтение для формы проверки и отчётов, ручной
 * повтор расшифровки. Единственное место, которое связывает работу, её файл записи
 * (audio_files.entity_type = 'student_work') и задачу расшифровки.
 */
@Service
@RequiredArgsConstructor
public class WorkRecordingService {

    /** Снимок записи работы для интерфейса: чего нет — то null. */
    public record WorkRecordingView(WorkRecordingDto recording, AudioTranscriptionDto transcription, boolean purged) {

        public static final WorkRecordingView NONE = new WorkRecordingView(null, null, false);
    }

    private final AudioFileRepository audioFileRepository;
    private final AudioTranscriptionRepository transcriptionRepository;
    private final AudioFileService audioFileService;
    private final TranscriptionJobService transcriptionJobService;
    private final AppConfig appConfig;

    /**
     * Сохраняет запись ответа и создаёт задачу расшифровки — в транзакции сдачи работы.
     * Права на работу и лимиты проверяет вызывающий сервис.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void attachRecording(StudentWork work, MultipartFile file, Integer durationSeconds, Long studentId) {
        AudioFile recording = audioFileService.storeStudentRecording(file, work.getId(), durationSeconds, studentId);
        transcriptionJobService.create(recording);
    }

    /**
     * Запись работы с расшифровкой. Для механик без записи (письмо, эссе) — всегда «ничего нет»;
     * purged = true, если запись была и её удалила очистка (иначе «аудио отправлено вне сайта»).
     */
    @Transactional(readOnly = true)
    public WorkRecordingView viewOf(StudentWork work) {
        if (!work.getTask().getMechanic().isRecordedAnswer()) {
            return WorkRecordingView.NONE;
        }
        AudioFile recording = audioFileRepository
                .findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, work.getId())
                .orElse(null);
        if (recording == null) {
            return new WorkRecordingView(null, null, work.getRecordingPurgedAt() != null);
        }
        AudioTranscriptionDto transcription = transcriptionRepository.findByAudioFileId(recording.getId())
                .map(WorkRecordingService::toDto)
                .orElse(null);
        return new WorkRecordingView(toDto(recording), transcription, false);
    }

    /** Ручной повтор расшифровки после исчерпания автоматических попыток. */
    @Transactional
    public AudioTranscriptionDto retryTranscription(StudentWork work) {
        if (!appConfig.getTranscription().configured()) {
            throw new ConflictException("Автоматическая расшифровка не настроена");
        }
        AudioFile recording = audioFileRepository
                .findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, work.getId())
                .orElseThrow(() -> new ConflictException(work.getRecordingPurgedAt() != null
                        ? "Запись ответа удалена очисткой — расшифровывать нечего"
                        : "Аудио отправлено вне сайта — расшифровывать нечего"));
        AudioTranscription job = transcriptionRepository.findByAudioFileId(recording.getId())
                .orElseThrow(() -> new ConflictException("Расшифровка этой записи не создавалась"));
        return toDto(transcriptionJobService.reset(job.getId()));
    }

    static WorkRecordingDto toDto(AudioFile recording) {
        return WorkRecordingDto.builder()
                .audioUrl(AudioFileUrls.url(recording.getPublicId()))
                .durationSeconds(recording.getDurationSeconds())
                .submittedAt(recording.getCreatedAt())
                .build();
    }

    static AudioTranscriptionDto toDto(AudioTranscription job) {
        return AudioTranscriptionDto.builder()
                .status(job.getStatus())
                .text(job.getText())
                .errorMessage(job.getStatus() == TranscriptionStatus.FAILED ? job.getErrorMessage() : null)
                .build();
    }
}
