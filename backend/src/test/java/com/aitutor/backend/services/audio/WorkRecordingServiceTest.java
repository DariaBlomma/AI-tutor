package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.dto.speaking.AudioTranscriptionDto;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.AudioTranscription;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.enums.TranscriptionStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import com.aitutor.backend.repositories.audio.AudioTranscriptionRepository;
import com.aitutor.backend.services.transcription.TranscriptionJobService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Запись устного ответа работы: приём при сдаче (файл + задача расшифровки), снимок для
 * формы проверки и отчётов (запись / «удалено очисткой» / «вне сайта») и ручной повтор.
 */
@ExtendWith(MockitoExtension.class)
class WorkRecordingServiceTest {

    private static final Long WORK_ID = 42L;
    private static final Long STUDENT_ID = 7L;
    private static final UUID PUBLIC_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

    @Mock
    private AudioFileRepository audioFileRepository;
    @Mock
    private AudioTranscriptionRepository transcriptionRepository;
    @Mock
    private AudioFileService audioFileService;
    @Mock
    private TranscriptionJobService transcriptionJobService;

    private AppConfig appConfig;
    private WorkRecordingService service;

    @BeforeEach
    void setUp() {
        appConfig = new AppConfig();
        AppConfig.Transcription config = appConfig.getTranscription();
        config.setUrl("https://provider.example/v1/audio/transcriptions");
        config.setApiKey("key");
        config.setModel("openai/whisper-large-v3");
        service = new WorkRecordingService(audioFileRepository, transcriptionRepository,
                audioFileService, transcriptionJobService, appConfig);
    }

    // ---------- attachRecording ----------

    @Test
    void attachRecording_storesFileAndCreatesTranscriptionJob() {
        StudentWork work = work(TaskMechanic.SPEAKING_INTERVIEW);
        MockMultipartFile file = new MockMultipartFile("file", "recording.webm", "audio/webm", new byte[]{1, 2, 3});
        AudioFile stored = AudioFile.builder().id(5L).publicId(PUBLIC_ID).build();
        when(audioFileService.storeStudentRecording(file, WORK_ID, 95, STUDENT_ID)).thenReturn(stored);

        service.attachRecording(work, file, 95, STUDENT_ID);

        verify(transcriptionJobService).create(stored);
    }

    // ---------- viewOf ----------

    @Test
    void viewOf_nonRecordedMechanic_nothingToShow() {
        assertThat(service.viewOf(work(TaskMechanic.PERSONAL_LETTER)))
                .isEqualTo(WorkRecordingService.WorkRecordingView.NONE);
        verifyNoInteractions(audioFileRepository, transcriptionRepository);
    }

    @Test
    void viewOf_recordingWithReadyTranscription_returnsBoth() {
        StudentWork work = work(TaskMechanic.SPEAKING_INTERVIEW);
        AudioFile recording = AudioFile.builder()
                .id(5L).publicId(PUBLIC_ID).durationSeconds(95).createdAt(Instant.parse("2026-12-25T10:00:00Z"))
                .build();
        AudioTranscription transcription = AudioTranscription.builder()
                .status(TranscriptionStatus.READY).text("Hello\n\nBye").build();
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.of(recording));
        when(transcriptionRepository.findByAudioFileId(5L)).thenReturn(Optional.of(transcription));

        WorkRecordingService.WorkRecordingView view = service.viewOf(work);

        assertThat(view.purged()).isFalse();
        assertThat(view.recording().getAudioUrl()).isEqualTo("/audio/files/" + PUBLIC_ID);
        assertThat(view.recording().getDurationSeconds()).isEqualTo(95);
        assertThat(view.recording().getSubmittedAt()).isEqualTo(Instant.parse("2026-12-25T10:00:00Z"));
        assertThat(view.transcription().getStatus()).isEqualTo(TranscriptionStatus.READY);
        assertThat(view.transcription().getText()).isEqualTo("Hello\n\nBye");
        assertThat(view.transcription().getErrorMessage()).isNull();
    }

    @Test
    void viewOf_failedTranscription_exposesErrorMessage() {
        AudioFile recording = AudioFile.builder().id(5L).publicId(PUBLIC_ID).build();
        AudioTranscription transcription = AudioTranscription.builder()
                .status(TranscriptionStatus.FAILED).errorMessage("Провайдер недоступен (HTTP 503)").build();
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.of(recording));
        when(transcriptionRepository.findByAudioFileId(5L)).thenReturn(Optional.of(transcription));

        WorkRecordingService.WorkRecordingView view = service.viewOf(work(TaskMechanic.READING_ALOUD));

        assertThat(view.transcription().getStatus()).isEqualTo(TranscriptionStatus.FAILED);
        assertThat(view.transcription().getErrorMessage()).isEqualTo("Провайдер недоступен (HTTP 503)");
    }

    @Test
    void viewOf_recordingWithoutTranscriptionFeature_returnsRecordingOnly() {
        // Расшифровка была выключена на момент сдачи: записи нет в audio_transcriptions.
        AudioFile recording = AudioFile.builder().id(5L).publicId(PUBLIC_ID).build();
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.of(recording));
        when(transcriptionRepository.findByAudioFileId(5L)).thenReturn(Optional.empty());

        WorkRecordingService.WorkRecordingView view = service.viewOf(work(TaskMechanic.SPEAKING_MONOLOGUE));

        assertThat(view.recording()).isNotNull();
        assertThat(view.transcription()).isNull();
    }

    @Test
    void viewOf_purgedByCleanup_flagsPurged() {
        StudentWork work = work(TaskMechanic.SPEAKING_QUESTIONS);
        work.setRecordingPurgedAt(Instant.now());
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.empty());

        WorkRecordingService.WorkRecordingView view = service.viewOf(work);

        assertThat(view.recording()).isNull();
        assertThat(view.transcription()).isNull();
        assertThat(view.purged()).isTrue();
    }

    @Test
    void viewOf_submittedOffSite_neitherRecordingNorPurged() {
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.empty());

        WorkRecordingService.WorkRecordingView view = service.viewOf(work(TaskMechanic.SPEAKING_INTERVIEW));

        assertThat(view).isEqualTo(WorkRecordingService.WorkRecordingView.NONE);
    }

    // ---------- retryTranscription ----------

    @Test
    void retryTranscription_failed_resetsAndReturnsDto() {
        AudioFile recording = AudioFile.builder().id(5L).publicId(PUBLIC_ID).build();
        AudioTranscription reset = AudioTranscription.builder().status(TranscriptionStatus.PENDING).attempts(0).build();
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.of(recording));
        when(transcriptionRepository.findByAudioFileId(5L))
                .thenReturn(Optional.of(AudioTranscription.builder().id(900L).status(TranscriptionStatus.FAILED).build()));
        when(transcriptionJobService.reset(900L)).thenReturn(reset);

        AudioTranscriptionDto result = service.retryTranscription(work(TaskMechanic.SPEAKING_INTERVIEW));

        assertThat(result.getStatus()).isEqualTo(TranscriptionStatus.PENDING);
        assertThat(result.getErrorMessage()).isNull();
    }

    @Test
    void retryTranscription_notConfigured_isRejected() {
        appConfig.getTranscription().setApiKey(null);

        assertThatThrownBy(() -> service.retryTranscription(work(TaskMechanic.SPEAKING_INTERVIEW)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("не настроена");
        verifyNoInteractions(audioFileRepository, transcriptionJobService);
    }

    @Test
    void retryTranscription_purgedRecording_isRejected() {
        StudentWork work = work(TaskMechanic.SPEAKING_INTERVIEW);
        work.setRecordingPurgedAt(Instant.now());
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.retryTranscription(work))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("удалена очисткой");
    }

    @Test
    void retryTranscription_submittedOffSite_isRejected() {
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.retryTranscription(work(TaskMechanic.SPEAKING_INTERVIEW)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("вне сайта");
    }

    @Test
    void retryTranscription_neverTranscribed_isRejected() {
        when(audioFileRepository.findByEntityTypeAndEntityId(AudioFileService.STUDENT_WORK_ENTITY_TYPE, WORK_ID))
                .thenReturn(Optional.of(AudioFile.builder().id(5L).publicId(PUBLIC_ID).build()));
        when(transcriptionRepository.findByAudioFileId(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.retryTranscription(work(TaskMechanic.SPEAKING_INTERVIEW)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("не создавалась");
        verify(transcriptionJobService, never()).reset(any());
    }

    // ---------- helpers ----------

    private static StudentWork work(TaskMechanic mechanic) {
        return StudentWork.builder()
                .id(WORK_ID)
                .task(Task.builder().mechanic(mechanic).items(List.of()).build())
                .build();
    }
}
