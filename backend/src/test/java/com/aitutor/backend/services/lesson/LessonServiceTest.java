package com.aitutor.backend.services.lesson;

import com.aitutor.backend.dto.lesson.LessonRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.repositories.TopicRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

/**
 * Создание урока: владение курсом, слаг из названия (+ суффикс при коллизии),
 * порядок = max + 1, темы/типы не обязательны.
 */
@ExtendWith(MockitoExtension.class)
class LessonServiceTest {

    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private TopicRepository topicRepository;
    @Mock
    private TaskTypeRepository taskTypeRepository;

    private LessonService lessonService;

    private Course course;
    private LessonRequest request;

    @BeforeEach
    void setUp() {
        lessonService = new LessonService(lessonRepository, courseRepository, topicRepository, taskTypeRepository);

        User teacher = User.builder().id(10L).build();
        course = Course.builder().id(5L).name("A2+ — B1").teacher(teacher).build();
        request = new LessonRequest(5L, "Lesson 1. All Tenses",
                Set.of(CefrLevel.A2), List.of(), List.of());

        lenient().when(courseRepository.findByIdAndDeletedAtIsNull(5L)).thenReturn(Optional.of(course));
        lenient().when(lessonRepository.findMaxSortOrderByCourseId(5L)).thenReturn(0);
        lenient().when(lessonRepository.save(any(Lesson.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void create_generatesSlugAndSortOrder() {
        when(lessonRepository.findBySlugAndDeletedAtIsNull("lesson-1-all-tenses"))
                .thenReturn(Optional.empty());

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getSlug()).isEqualTo("lesson-1-all-tenses");
        assertThat(lesson.getSortOrder()).isEqualTo(1);
        assertThat(lesson.getTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(lesson.getCreatedBy().getId()).isEqualTo(10L);
    }

    @Test
    void create_slugCollision_appendsSuffix() {
        when(lessonRepository.findBySlugAndDeletedAtIsNull("lesson-1-all-tenses"))
                .thenReturn(Optional.of(Lesson.builder().id(1L).build()));
        when(lessonRepository.findBySlugAndDeletedAtIsNull("lesson-1-all-tenses-2"))
                .thenReturn(Optional.empty());

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getSlug()).isEqualTo("lesson-1-all-tenses-2");
        assertThat(lesson.getSortOrder()).isEqualTo(1);
    }

    @Test
    void create_courseOfAnotherTeacher_throwsAccessDenied() {
        assertThatThrownBy(() -> lessonService.create(request, 99L))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("другому учителю");
    }

    @Test
    void create_unknownCourse_throwsNotFound() {
        when(courseRepository.findByIdAndDeletedAtIsNull(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> lessonService.create(request, 10L))
                .isInstanceOf(com.aitutor.backend.exceptions.ResourceNotFoundException.class);
    }

    @Test
    void create_russianTitleSlugifies() {
        when(lessonRepository.findBySlugAndDeletedAtIsNull("urok-1-vse-vremena"))
                .thenReturn(Optional.empty());
        request = new LessonRequest(5L, "Урок 1. Все времена",
                Set.of(CefrLevel.A2), List.of(), List.of());

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getSlug()).isEqualTo("urok-1-vse-vremena");
    }

    @Test
    void create_onlyPunctuationTitle_throwsInvalidRequest() {
        request = new LessonRequest(5L, "??? !!!",
                Set.of(CefrLevel.A2), List.of(), List.of());

        assertThatThrownBy(() -> lessonService.create(request, 10L))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("слаг");
    }
}
