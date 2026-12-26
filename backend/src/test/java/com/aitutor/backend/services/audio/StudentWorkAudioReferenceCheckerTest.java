package com.aitutor.backend.services.audio;

import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Записи ответов учеников как источник ссылок на аудио: файл используется, пока существует
 * его работа; пакетовая проверка отдаёт URL всех записей с живой работой одним запросом.
 * Без этого проверщика ежедневная очистка удаляла бы записи как сирот.
 */
@ExtendWith(MockitoExtension.class)
class StudentWorkAudioReferenceCheckerTest {

    private static final Long WORK_ID = 42L;

    @Mock
    private AudioFileRepository audioFileRepository;
    @Mock
    private StudentWorkRepository studentWorkRepository;

    private StudentWorkAudioReferenceChecker checker;

    @BeforeEach
    void setUp() {
        checker = new StudentWorkAudioReferenceChecker(audioFileRepository, studentWorkRepository);
    }

    @Test
    void isReferenced_recordingWithLiveWork_true() {
        when(studentWorkRepository.existsById(WORK_ID)).thenReturn(true);

        assertThat(checker.isReferenced(recording(WORK_ID))).isTrue();
    }

    @Test
    void isReferenced_workGone_false() {
        when(studentWorkRepository.existsById(WORK_ID)).thenReturn(false);

        assertThat(checker.isReferenced(recording(WORK_ID))).isFalse();
    }

    @Test
    void isReferenced_teacherFile_false() {
        AudioFile teacherFile = AudioFile.builder().publicId(UUID.randomUUID()).build();

        assertThat(checker.isReferenced(teacherFile)).isFalse();
        verifyNoInteractions(studentWorkRepository);
    }

    @Test
    void findReferencedUrls_returnsOnlyRecordingsWithLiveWork() {
        UUID live = UUID.randomUUID();
        UUID gone = UUID.randomUUID();
        when(audioFileRepository.findPublicIdsWithLiveWork(AudioFileService.STUDENT_WORK_ENTITY_TYPE))
                .thenReturn(List.of(live));

        Set<String> urls = checker.findReferencedUrls();

        assertThat(urls).containsExactly("/audio/files/" + live);
        assertThat(urls).doesNotContain("/audio/files/" + gone);
    }

    @Test
    void findReferencedUrls_noRecordings_emptySet() {
        when(audioFileRepository.findPublicIdsWithLiveWork(AudioFileService.STUDENT_WORK_ENTITY_TYPE))
                .thenReturn(List.of());

        assertThat(checker.findReferencedUrls()).isEmpty();
    }

    private static AudioFile recording(Long workId) {
        return AudioFile.builder()
                .id(1L)
                .publicId(UUID.randomUUID())
                .entityType(AudioFileService.STUDENT_WORK_ENTITY_TYPE)
                .entityId(Optional.ofNullable(workId).orElse(null))
                .build();
    }
}
