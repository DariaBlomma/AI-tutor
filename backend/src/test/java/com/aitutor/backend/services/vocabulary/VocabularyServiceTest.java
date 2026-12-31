package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyCreateRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyKind;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Создание словариков: до двух записей за сохранение (New words / Pronunciation),
 * пустые блоки не сохраняются, автотитул с датой, владение уроком и учеником.
 */
@ExtendWith(MockitoExtension.class)
class VocabularyServiceTest {

    private static final Long TEACHER_ID = 10L;
    private static final Long STUDENT_ID = 20L;

    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private VocabularyRepository vocabularyRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;

    private VocabularyService vocabularyService;

    private Lesson lesson;

    @BeforeEach
    void setUp() {
        vocabularyService = new VocabularyService(lessonRepository, vocabularyRepository,
                userRepository, new StudentAccessService(studentProfileRepository), new VocabularyMapper());

        User teacher = User.builder().id(TEACHER_ID).build();
        lesson = Lesson.builder()
                .id(1L)
                .title("Lesson 1. All Tenses")
                .course(Course.builder().id(5L).name("A2+ — B1").teacher(teacher).build())
                .build();

        lenient().when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(lesson));
        lenient().when(studentProfileRepository.findByTeacherId(TEACHER_ID))
                .thenReturn(List.of(studentProfile()));
        lenient().when(userRepository.findActiveById(STUDENT_ID))
                .thenReturn(Optional.of(User.builder().id(STUDENT_ID).role(UserRole.STUDENT).build()));
        lenient().when(vocabularyRepository.save(any(Vocabulary.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void create_bothBlocksEmpty_throwsInvalidRequest() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID, List.of(), List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("хотя бы один блок");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_onlyNewWords_savesSingleVocabularyWithTitle() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe", "make up"), List.of());

        List<VocabularyResponse> response = vocabularyService.create(request, TEACHER_ID);

        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"));
        assertThat(response).hasSize(1);
        assertThat(response.get(0).getKind()).isEqualTo(VocabularyKind.NEW_WORDS);
        assertThat(response.get(0).getTitle()).isEqualTo("Lesson 1. All Tenses. New words | " + date);

        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        Vocabulary saved = captor.getValue();
        assertThat(saved.getWords()).extracting("content").containsExactly("believe", "make up");
        assertThat(saved.getWords()).extracting("sortOrder").containsExactly(1, 2);
        assertThat(saved.getStudent().getId()).isEqualTo(STUDENT_ID);
        assertThat(saved.getCreatedBy().getId()).isEqualTo(TEACHER_ID);
    }

    @Test
    void create_bothBlocks_savesTwoSeparateVocabularies() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe"), List.of("bɪˈliːv"));

        List<VocabularyResponse> response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response).hasSize(2);
        assertThat(response).extracting("kind")
                .containsExactly(VocabularyKind.NEW_WORDS, VocabularyKind.PRONUNCIATION);
        verify(vocabularyRepository, org.mockito.Mockito.times(2)).save(any(Vocabulary.class));
    }

    @Test
    void create_blankLinesDropped() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("  believe  ", "   ", ""), List.of());

        List<VocabularyResponse> response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response).hasSize(1);
        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        assertThat(captor.getValue().getWords()).extracting("content").containsExactly("believe");
    }

    @Test
    void create_lessonOfAnotherTeacher_throwsAccessDenied() {
        User otherTeacher = User.builder().id(99L).build();
        lesson = Lesson.builder().id(1L).title("T")
                .course(Course.builder().id(5L).name("C").teacher(otherTeacher).build())
                .build();
        when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(lesson));

        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe"), List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("другому учителю");
    }

    @Test
    void create_studentNotOwned_throwsAccessDenied() {
        when(studentProfileRepository.findByTeacherId(TEACHER_ID)).thenReturn(List.of());
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe"), List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("не привязан");
    }

    @Test
    void create_unknownLesson_throwsNotFound() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.empty());
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe"), List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private com.aitutor.backend.entities.StudentProfile studentProfile() {
        return com.aitutor.backend.entities.StudentProfile.builder()
                .user(User.builder().id(STUDENT_ID).role(UserRole.STUDENT).build())
                .teacher(User.builder().id(TEACHER_ID).build())
                .build();
    }
}
