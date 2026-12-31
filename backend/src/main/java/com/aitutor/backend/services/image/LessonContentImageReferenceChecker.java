package com.aitutor.backend.services.image;

import com.aitutor.backend.entities.ImageFile;
import com.aitutor.backend.helpers.ImageFileUrls;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Ссылки на картинки через lessons.content (блоки теории и иллюстрации в конструкторе уроков):
 * связь хранится в JSONB content произвольной структуры, URL канонический /image/files/{publicId}.
 * Зеркалит TaskContextImageReferenceChecker.
 */
@Component
@RequiredArgsConstructor
public class LessonContentImageReferenceChecker implements ImageReferenceChecker {

    private final LessonRepository lessonRepository;

    @Override
    public boolean isReferenced(ImageFile file) {
        return lessonRepository.existsLiveReferenceByImageUrl(ImageFileUrls.url(file.getPublicId()));
    }

    @Override
    public Set<String> findReferencedUrls() {
        return lessonRepository.findLiveReferencedImageUrls().stream()
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }
}
