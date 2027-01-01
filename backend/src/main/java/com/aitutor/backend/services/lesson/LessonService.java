package com.aitutor.backend.services.lesson;

import com.aitutor.backend.dto.lesson.LessonRequest;
import com.aitutor.backend.dto.lesson.LessonUpdateRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.entities.Topic;
import com.aitutor.backend.enums.LessonStyle;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.TopicRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.aitutor.backend.repositories.theory.TheoryBlockRepository;
import com.aitutor.backend.security.SecurityUtils;
import com.aitutor.backend.services.lesson.content.LessonContentValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Уроки учебного каталога: создание/обновление/удаление учителем. Чтение каталога — в CatalogService.
 * Контент секций урока — JSONB-документ, валидируется LessonContentValidator;
 * ссылки из контента (задания банка, блоки теории) проверяются здесь.
 */
@Service
@RequiredArgsConstructor
public class LessonService {

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final TopicRepository topicRepository;
    private final TaskTypeRepository taskTypeRepository;
    private final TaskRepository taskRepository;
    private final TheoryBlockRepository theoryBlockRepository;
    private final LessonContentValidator lessonContentValidator;
    private final ObjectMapper objectMapper;

    /**
     * Создание урока: курс принадлежит учителю, темы/типы — из общих справочников заданий,
     * слаг генерится из названия (при коллизии — суффикс), порядок — в конец курса (max + 1).
     * Контент секций (style + content) необязателен — урок можно собрать позже.
     */
    @Transactional
    public Lesson create(LessonRequest request, Long teacherId) {
        Course course = courseRepository.findByIdAndDeletedAtIsNull(request.getCourseId())
                .orElseThrow(() -> new ResourceNotFoundException("Курс не найден"));
        if (!course.getTeacher().getId().equals(teacherId) && !SecurityUtils.isAdmin()) {
            throw new AccessDeniedException("Курс принадлежит другому учителю");
        }
        assertCourseEditable(course);

        Lesson lesson = Lesson.builder()
                .course(course)
                .slug(generateSlug(request.getTitle()))
                .title(request.getTitle().trim())
                .sortOrder(lessonRepository.findMaxSortOrderByCourseId(course.getId()) + 1)
                .createdBy(course.getTeacher())
                .levels(new HashSet<>(request.getLevels()))
                .topics(new HashSet<>(requireTopics(request.getTopicIds())))
                .taskTypes(new HashSet<>(requireTaskTypes(request.getTaskTypeIds())))
                .style(request.getStyle() == null ? LessonStyle.CASUAL : request.getStyle())
                .content(validateContent(request.getContent(), teacherId))
                .build();
        return lessonRepository.save(lesson);
    }

    /**
     * Обновление мета + контента урока. Слаг не пересчитывается (мост к фронтовой вьюхе
     * должен оставаться стабильным), курс не переносится. Ссылки из контента на задания
     * и блоки теории проверяются заново.
     */
    @Transactional
    public Lesson update(Long id, LessonUpdateRequest request, Long teacherId) {
        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Урок не найден: id=" + id));
        assertOwnedByTeacher(lesson, teacherId);
        assertCourseEditable(lesson.getCourse());

        lesson.setTitle(request.getTitle().trim());
        lesson.setLevels(new HashSet<>(request.getLevels()));
        lesson.setTopics(new HashSet<>(requireTopics(request.getTopicIds())));
        lesson.setTaskTypes(new HashSet<>(requireTaskTypes(request.getTaskTypeIds())));
        lesson.setStyle(request.getStyle() == null ? LessonStyle.CASUAL : request.getStyle());
        lesson.setContent(validateContent(request.getContent(), teacherId));
        return lesson;
    }

    /** Мягкое удаление урока; слаг освобождается для повторного использования (частичный уникальный индекс). */
    @Transactional
    public void delete(Long id, Long teacherId) {
        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Урок не найден: id=" + id));
        assertOwnedByTeacher(lesson, teacherId);
        assertCourseEditable(lesson.getCourse());
        lesson.setDeletedAt(Instant.now());
    }

    /** Учитель — владелец курса урока (админ — надмножество и правит любые уроки). */
    private void assertOwnedByTeacher(Lesson lesson, Long teacherId) {
        if (!Objects.equals(lesson.getCourse().getTeacher().getId(), teacherId) && !SecurityUtils.isAdmin()) {
            throw new AccessDeniedException("Урок принадлежит другому учителю");
        }
    }

    /** Правка курса/уроков учителем — только пока курс ещё не назначен ученикам; админ может всегда. */
    private static void assertCourseEditable(Course course) {
        if (!SecurityUtils.isAdmin() && !course.getStudents().isEmpty()) {
            throw new InvalidRequestException("Курс назначен ученикам — правка недоступна");
        }
    }

    /** Валидация контента секций + существование заданий банка, на которые он ссылается. */
    private String validateContent(String contentJson, Long teacherId) {
        if (contentJson == null || contentJson.isBlank()) {
            return null;
        }
        LessonContentValidator.LessonContentReferences references = lessonContentValidator.validate(contentJson);
        List<Long> taskIds = references.taskIds().stream().distinct().toList();
        if (!taskIds.isEmpty()
                && taskRepository.findAllByIdInAndDeletedAtIsNull(taskIds).size() != taskIds.size()) {
            throw new InvalidRequestException("Задание из контента урока не найдено или удалено");
        }
        List<Long> theoryIds = references.theoryIds().stream().distinct().toList();
        if (!theoryIds.isEmpty()) {
            // Библиотека блоков теории общая: любой активный блок можно сослать из урока.
            Map<Long, com.aitutor.backend.entities.TheoryBlock> blocksById = theoryBlockRepository
                    .findAllByIdInAndDeletedAtIsNull(theoryIds)
                    .stream()
                    .collect(Collectors.toMap(com.aitutor.backend.entities.TheoryBlock::getId, block -> block));
            if (blocksById.size() != theoryIds.size()) {
                throw new InvalidRequestException("Блок теории не найден или удалён");
            }
            contentJson = resolveTheorySnapshots(contentJson, blocksById);
        }
        return contentJson;
    }

    /**
     * Дописывает в секции THEORY снимки блоков ({theoryId, theoryText, theoryImageUrl}):
     * ученик получает самодостаточный контент; редактирование блока позже не меняет урок
     * (по образцу exam-снимков у заданий).
     */
    private String resolveTheorySnapshots(String contentJson, Map<Long, com.aitutor.backend.entities.TheoryBlock> blocksById) {
        try {
            JsonNode root = objectMapper.readTree(contentJson);
            JsonNode sections = root.get("sections");
            if (sections == null || !sections.isArray()) {
                return contentJson;
            }
            for (JsonNode section : sections) {
                if (!section.isObject()) {
                    continue;
                }
                JsonNode items = section.get("items");
                if (items == null || !items.isArray()) {
                    continue;
                }
                for (JsonNode item : items) {
                    if (!item.isObject()) {
                        continue;
                    }
                    JsonNode theoryId = item.get("theoryId");
                    if (theoryId == null || !theoryId.isInt()) {
                        continue;
                    }
                    com.aitutor.backend.entities.TheoryBlock block = blocksById.get((long) theoryId.asInt());
                    if (block == null) {
                        continue;
                    }
                    ObjectNode itemNode = (ObjectNode) item;
                    itemNode.put("theoryText", block.getText() == null ? "" : block.getText());
                    itemNode.set("theoryImages", objectMapper.valueToTree(
                            block.getImages() == null ? List.of() : block.getImages()));
                }
            }
            return objectMapper.writeValueAsString(root);
        } catch (Exception e) {
            // Документ уже прошёл структурную валидацию: сюда теоретически попасть нельзя.
            throw new InvalidRequestException("Контент урока: некорректный JSON");
        }
    }

    /** Удалённые/несуществующие темы и типы привязывать нельзя (soft-delete справочников). */
    private List<Topic> requireTopics(List<Long> topicIds) {
        if (topicIds == null || topicIds.isEmpty()) {
            return List.of();
        }
        return requireExisting(topicRepository.findAllByIdInAndDeletedAtIsNull(topicIds), topicIds, "Тема");
    }

    private List<TaskType> requireTaskTypes(List<Long> taskTypeIds) {
        if (taskTypeIds == null || taskTypeIds.isEmpty()) {
            return List.of();
        }
        return requireExisting(taskTypeRepository.findAllByIdInAndDeletedAtIsNull(taskTypeIds), taskTypeIds, "Грамматический тип");
    }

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
