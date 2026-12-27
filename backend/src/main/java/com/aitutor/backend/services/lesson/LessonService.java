package com.aitutor.backend.services.lesson;

import com.aitutor.backend.dto.lesson.LessonRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.entities.Topic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.aitutor.backend.repositories.TopicRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;

/**
 * Уроки учебного каталога: создание учителем. Чтение каталога — в CatalogService.
 */
@Service
@RequiredArgsConstructor
public class LessonService {

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final TopicRepository topicRepository;
    private final TaskTypeRepository taskTypeRepository;

    /**
     * Создание урока: курс принадлежит учителю, темы/типы — из общих справочников заданий,
     * слаг генерится из названия (при коллизии — суффикс), порядок — в конец курса (max + 1).
     */
    @Transactional
    public Lesson create(LessonRequest request, Long teacherId) {
        Course course = courseRepository.findByIdAndDeletedAtIsNull(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Курс не найден"));
        if (!course.getTeacher().getId().equals(teacherId)) {
            throw new AccessDeniedException("Курс принадлежит другому учителю");
        }

        List<Topic> topics = request.getTopicIds() == null || request.getTopicIds().isEmpty()
                ? List.of()
                : requireExisting(topicRepository.findAllByIdInAndDeletedAtIsNull(request.getTopicIds()),
                request.getTopicIds(), "Тема");
        List<TaskType> taskTypes = request.getTaskTypeIds() == null || request.getTaskTypeIds().isEmpty()
                ? List.of()
                : requireExisting(taskTypeRepository.findAllByIdInAndDeletedAtIsNull(request.getTaskTypeIds()),
                request.getTaskTypeIds(), "Грамматический тип");

        Lesson lesson = Lesson.builder()
                .course(course)
                .slug(generateSlug(request.getTitle()))
                .title(request.getTitle().trim())
                .sortOrder(lessonRepository.findMaxSortOrderByCourseId(course.getId()) + 1)
                .createdBy(course.getTeacher())
                .levels(new HashSet<>(request.getLevels()))
                .topics(new HashSet<>(topics))
                .taskTypes(new HashSet<>(taskTypes))
                .build();
        return lessonRepository.save(lesson);
    }

    /** Удалённые/несуществующие темы и типы привязывать нельзя (soft-delete справочников). */
    private <T> List<T> requireExisting(List<T> found, List<Long> requestedIds, String label) {
        if (found.size() != requestedIds.stream().distinct().count()) {
            throw new InvalidRequestException(label + " не найден или удалён");
        }
        return found;
    }

    private String generateSlug(String title) {
        String base = SlugGenerator.fromTitle(title);
        if (base.isEmpty()) {
            throw new InvalidRequestException("Не удалось сформировать слаг урока — измените название");
        }
        String slug = base;
        int suffix = 2;
        while (lessonRepository.findBySlugAndDeletedAtIsNull(slug).isPresent()) {
            slug = base + "-" + suffix;
            suffix++;
        }
        return slug;
    }
}
