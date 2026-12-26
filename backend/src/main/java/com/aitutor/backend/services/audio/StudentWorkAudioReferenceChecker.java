package com.aitutor.backend.services.audio;

import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

/**
 * Записи устных ответов учеников (audio_files.entity_type = 'student_work'): файл используется,
 * пока существует его работа. Без этого проверщика ежедневная очистка удаляла бы записи как
 * «никем не используемые». Жизненным циклом проверенных записей распоряжается отдельная
 * ежемесячная очистка (StudentRecordingPurgeJob).
 */
@Component
@RequiredArgsConstructor
public class StudentWorkAudioReferenceChecker implements AudioReferenceChecker {

    private final AudioFileRepository audioFileRepository;
    private final StudentWorkRepository studentWorkRepository;

    @Override
    public boolean isReferenced(AudioFile file) {
        return AudioFileService.STUDENT_WORK_ENTITY_TYPE.equals(file.getEntityType())
                && file.getEntityId() != null
                && studentWorkRepository.existsById(file.getEntityId());
    }

    @Override
    public Set<String> findReferencedUrls() {
        return audioFileRepository
                .findPublicIdsWithLiveWork(AudioFileService.STUDENT_WORK_ENTITY_TYPE).stream()
                .map(AudioFileUrls::url)
                .collect(Collectors.toSet());
    }
}
