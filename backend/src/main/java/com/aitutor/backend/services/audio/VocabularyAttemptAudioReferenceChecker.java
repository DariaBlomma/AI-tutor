package com.aitutor.backend.services.audio;

import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptWordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Set;
import java.util.stream.Collectors;

/**
 * Записи слов в «Произношении» словаря (audio_files.entity_type = 'vocabulary_attempt'):
 * файл используется, пока существует строка ответа попытки, к которой он привязан. Без этого
 * проверщика ежедневная очистка удаляла бы записи учеников как «никем не используемые».
 * Отдельной ежемесячной очистки для них нет.
 */
@Component
@RequiredArgsConstructor
public class VocabularyAttemptAudioReferenceChecker implements AudioReferenceChecker {

    private final VocabularyAttemptWordRepository vocabularyAttemptWordRepository;

    @Override
    public boolean isReferenced(AudioFile file) {
        return AudioFileService.VOCABULARY_ATTEMPT_ENTITY_TYPE.equals(file.getEntityType())
                && file.getEntityId() != null
                && vocabularyAttemptWordRepository.existsById(file.getEntityId());
    }

    @Override
    public Set<String> findReferencedUrls() {
        return vocabularyAttemptWordRepository.findReferencedAudioPublicIds().stream()
                .map(AudioFileUrls::url)
                .collect(Collectors.toSet());
    }
}
