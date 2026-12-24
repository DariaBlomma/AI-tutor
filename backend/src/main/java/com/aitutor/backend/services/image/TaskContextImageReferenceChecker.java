package com.aitutor.backend.services.image;

import com.aitutor.backend.entities.ImageFile;
import com.aitutor.backend.helpers.ImageFileUrls;
import com.aitutor.backend.repositories.task.TaskRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Ссылки на картинки через tasks.context.imageUrls (массив; материалы монолога ЕГЭ) —
 * пока единственный источник: связь хранится в JSONB context, а не в image_files.entity_id.
 * Зеркалит TaskContextAudioReferenceChecker.
 */
@Component
@RequiredArgsConstructor
public class TaskContextImageReferenceChecker implements ImageReferenceChecker {

    private final TaskRepository taskRepository;

    @Override
    public boolean isReferenced(ImageFile file) {
        return taskRepository.existsLiveReferenceByImageUrl(ImageFileUrls.url(file.getPublicId()));
    }

    @Override
    public Set<String> findReferencedUrls() {
        return taskRepository.findLiveReferencedImageUrls().stream()
                .collect(Collectors.toCollection(LinkedHashSet::new));
    }
}

