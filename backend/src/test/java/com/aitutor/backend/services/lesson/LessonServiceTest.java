package com.aitutor.backend.services.lesson;

import com.aitutor.backend.dto.lesson.LessonRequest;
import com.aitutor.backend.dto.lesson.LessonUpdateRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.TheoryBlock;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.LessonStyle;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.repositories.TopicRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.aitutor.backend.repositories.theory.TheoryBlockRepository;
import com.aitutor.backend.services.lesson.content.LessonContentValidator;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Создание урока: владение курсом, слаг из названия (+ суффикс при коллизии),
 * порядок = max + 1, темы/типы не обязательны. Обновление/удаление: владение уроком,
 * слаг остаётся стабильным, контент валидируется.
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
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private TheoryBlockRepository theoryBlockRepository;
    @Mock
    private LessonContentValidator lessonContentValidator;

    private LessonService lessonService;

    private Course course;
    private LessonRequest request;

    @BeforeEach
    void setUp() {
        // Реальный маппер, а не мок: на нём же резолвятся снимки THEORY-секций.
        lessonService = new LessonService(lessonRepository, courseRepository, topicRepository, taskTypeRepository,
                taskRepository, theoryBlockRepository, lessonContentValidator, JsonMapper.builder().build());

        User teacher = User.builder().id(10L).build();
        course = Course.builder().id(5L).name("A2+ — B1").teacher(teacher).build();
        request = new LessonRequest(5L, "Lesson 1. All Tenses",
                Set.of(CefrLevel.A2), List.of(), List.of(), null, null);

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
        assertThat(lesson.getStyle()).isEqualTo(LessonStyle.CASUAL);
        assertThat(lesson.getContent()).isNull();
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
                Set.of(CefrLevel.A2), List.of(), List.of(), null, null);

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getSlug()).isEqualTo("urok-1-vse-vremena");
    }

    @Test
    void create_onlyPunctuationTitle_throwsInvalidRequest() {
        request = new LessonRequest(5L, "??? !!!",
                Set.of(CefrLevel.A2), List.of(), List.of(), null, null);

        assertThatThrownBy(() -> lessonService.create(request, 10L))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("слаг");
    }

    @Test
    void create_withContent_validatesAndStores() {
        request = new LessonRequest(5L, "Lesson with content", Set.of(CefrLevel.A2), List.of(), List.of(),
                LessonStyle.NEW_YEAR, "{\"version\":1,\"sections\":[]}");
        lenient().when(lessonRepository.findBySlugAndDeletedAtIsNull(any(String.class))).thenReturn(Optional.empty());
        when(lessonContentValidator.validate("{\"version\":1,\"sections\":[]}"))
                .thenReturn(new LessonContentValidator.LessonContentReferences(List.of(), List.of()));

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getStyle()).isEqualTo(LessonStyle.NEW_YEAR);
        assertThat(lesson.getContent()).isEqualTo("{\"version\":1,\"sections\":[]}");
    }

    @Test
    void create_withUnknownTaskId_throwsInvalidRequest() {
        String content = "{\"version\":1,\"sections\":[{\"type\":\"TASKS\",\"taskIds\":[7]}]}";
        request = new LessonRequest(5L, "Lesson with tasks", Set.of(CefrLevel.A2), List.of(), List.of(), null, content);
        lenient().when(lessonRepository.findBySlugAndDeletedAtIsNull(any(String.class))).thenReturn(Optional.empty());
        when(lessonContentValidator.validate(content))
                .thenReturn(new LessonContentValidator.LessonContentReferences(List.of(7L), List.of()));
        when(taskRepository.findAllByIdInAndDeletedAtIsNull(List.of(7L))).thenReturn(List.of());

        assertThatThrownBy(() -> lessonService.create(request, 10L))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Задание из контента урока");
    }

    @Test
    void create_resolvesTheorySnapshotIntoContent() {
        String content = "{\"version\":1,\"sections\":["
                + "{\"type\":\"THEORY\",\"grammarTypeIds\":[1],\"items\":[{\"theoryId\":3}]}"
                + "]}";
        request = new LessonRequest(5L, "Lesson with theory", Set.of(CefrLevel.A2), List.of(), List.of(), null, content);
        lenient().when(lessonRepository.findBySlugAndDeletedAtIsNull(any(String.class))).thenReturn(Optional.empty());
        when(lessonContentValidator.validate(content))
                .thenReturn(new LessonContentValidator.LessonContentReferences(List.of(), List.of(3L)));
        TheoryBlock block = TheoryBlock.builder().id(3L).title("Present Simple")
                .images(List.of("/image/files/abc")).text("To be: am / is / are")
                .teacher(User.builder().id(10L).build())
                .build();
        when(theoryBlockRepository.findAllByIdInAndDeletedAtIsNull(List.of(3L))).thenReturn(List.of(block));

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getContent()).contains("\"theoryId\":3");
        assertThat(lesson.getContent()).contains("\"theoryText\":\"To be: am / is / are\"");
        assertThat(lesson.getContent()).contains("\"theoryImages\":[\"/image/files/abc\"]");
    }

    @Test
    void create_foreignTheoryBlock_resolvesSnapshot() {
        // Библиотека блоков общая: блок другого учителя можно сослать из урока.
        String content = "{\"version\":1,\"sections\":[{\"type\":\"THEORY\",\"grammarTypeIds\":[1],\"items\":[{\"theoryId\":9}]}]}";
        request = new LessonRequest(5L, "Lesson foreign theory", Set.of(CefrLevel.A2), List.of(), List.of(), null, content);
        lenient().when(lessonRepository.findBySlugAndDeletedAtIsNull(any(String.class))).thenReturn(Optional.empty());
        when(lessonContentValidator.validate(content))
                .thenReturn(new LessonContentValidator.LessonContentReferences(List.of(), List.of(9L)));
        TheoryBlock block = TheoryBlock.builder().id(9L).title("To be")
                .images(List.of("/image/files/xyz")).text("am / is / are")
                .teacher(User.builder().id(99L).build())
                .build();
        when(theoryBlockRepository.findAllByIdInAndDeletedAtIsNull(List.of(9L))).thenReturn(List.of(block));

        Lesson lesson = lessonService.create(request, 10L);

        assertThat(lesson.getContent()).contains("\"theoryImages\":[\"/image/files/xyz\"]");
    }

    @Test
    void update_keepsSlugAndAppliesContent() {
        Lesson lesson = Lesson.builder().id(1L).course(course).slug("lesson-1-all-tenses")
                .title("Old title").build();
        when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(lesson));
        LessonUpdateRequest updateRequest = new LessonUpdateRequest("New title", Set.of(CefrLevel.B1),
                List.of(), List.of(), LessonStyle.NEW_YEAR, null);

        Lesson updated = lessonService.update(1L, updateRequest, 10L);

        assertThat(updated.getSlug()).isEqualTo("lesson-1-all-tenses");
        assertThat(updated.getTitle()).isEqualTo("New title");
        assertThat(updated.getStyle()).isEqualTo(LessonStyle.NEW_YEAR);
    }

    @Test
    void update_lessonOfAnotherTeacher_throwsAccessDenied() {
        Lesson lesson = Lesson.builder().id(1L).course(course).slug("slug").title("Old").build();
        when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(lesson));
        LessonUpdateRequest updateRequest = new LessonUpdateRequest("New", Set.of(CefrLevel.A2),
                List.of(), List.of(), null, null);

        assertThatThrownBy(() -> lessonService.update(1L, updateRequest, 99L))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void delete_marksLessonDeleted() {
        Lesson lesson = Lesson.builder().id(1L).course(course).slug("slug").title("Old").build();
        when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(lesson));

        lessonService.delete(1L, 10L);

        assertThat(lesson.getDeletedAt()).isNotNull();
        verify(lessonRepository, never()).save(any());
    }
}
