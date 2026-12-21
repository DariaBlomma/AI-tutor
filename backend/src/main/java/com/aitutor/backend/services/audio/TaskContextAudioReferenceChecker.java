package com.aitutor.backend.services.audio;

import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.repositories.task.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

/**
 * Ссылки на аудио через tasks.context.audioUrl — пока единственный источник файлов: связь
 * хранится в JSONB context, а не в audio_files.entity_id (миграция 018).
 */
@Component
@RequiredArgsConstructor
public class TaskContextAudioReferenceChecker implements AudioReferenceChecker {

    private final TaskRepository taskRepository;

    @Override
    public boolean isReferenced(AudioFile file) {
        return taskRepository.existsLiveReferenceByAudioUrl(AudioFileUrls.url(file.getPublicId()));
    }

    @Override
    public Set<String> findReferencedUrls() {
        return taskRepository.findLiveReferencedAudioUrls(AudioFileUrls.URL_PREFIX + "%").stream()
                .collect(Collectors.toSet());
    }
}
