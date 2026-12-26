package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Ежемесячная очистка записей ответов: кандидатов отбирает репозиторий по критерию
 * «работа проверена раньше срока хранения», каждый файл удаляется через сервис (своя транзакция
 * и перепроверка критерия); срок берётся из app.audio.recording-retention.
 */
@ExtendWith(MockitoExtension.class)
class StudentRecordingPurgeJobTest {

    @Mock
    private AudioFileRepository audioFileRepository;
    @Mock
    private AudioFileService audioFileService;

    private StudentRecordingPurgeJob job;

    @BeforeEach
    void setUp() {
        AppConfig appConfig = new AppConfig();
        appConfig.getAudio().setRecordingRetention(Duration.ofDays(7));
        job = new StudentRecordingPurgeJob(audioFileRepository, audioFileService, appConfig);
    }

    @Test
    void purgeReviewed_delegatesEachCandidateWithRetentionCutoff() {
        AudioFile first = AudioFile.builder().id(1L).build();
        AudioFile second = AudioFile.builder().id(2L).build();
        when(audioFileRepository.findPurgeableStudentRecordings(eq(AudioFileService.STUDENT_WORK_ENTITY_TYPE), any()))
                .thenReturn(List.of(first, second));
        when(audioFileService.purgeStudentRecording(eq(first), any())).thenReturn(true);
        when(audioFileService.purgeStudentRecording(eq(second), any())).thenReturn(false);

        job.purgeReviewed();

        ArgumentCaptor<Instant> cutoff = ArgumentCaptor.forClass(Instant.class);
        verify(audioFileRepository).findPurgeableStudentRecordings(
                eq(AudioFileService.STUDENT_WORK_ENTITY_TYPE), cutoff.capture());
        // Отсечка — ровно срок хранения назад: запись держится неделю после проверки.
        assertThat(Duration.between(cutoff.getValue(), Instant.now())).isCloseTo(Duration.ofDays(7), Duration.ofSeconds(5));
        verify(audioFileService).purgeStudentRecording(eq(first), eq(cutoff.getValue()));
        verify(audioFileService).purgeStudentRecording(eq(second), eq(cutoff.getValue()));
    }

    @Test
    void purgeReviewed_noCandidates_nothingIsDeleted() {
        when(audioFileRepository.findPurgeableStudentRecordings(any(), any())).thenReturn(List.of());

        job.purgeReviewed();

        verify(audioFileService, never()).purgeStudentRecording(any(), any());
    }
}
