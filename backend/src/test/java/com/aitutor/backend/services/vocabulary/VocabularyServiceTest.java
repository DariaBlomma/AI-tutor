package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyCreateRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.mappers.teacher.TeacherMapperImpl;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyAssignedStudent;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyWordCount;
import com.aitutor.backend.services.access.StudentAccessService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Словари: создание словариков со страницы урока (до двух записей за сохранение, автотитул,
 * владение уроком и учеником) и список (счётчики слов и своих учеников, ученик индивидуального
 * словаря, проверка «свой ученик» в фильтре, админ). Видимость общих/индивидуальных —
 * в VocabularySpecificationsTest.
 */
@ExtendWith(MockitoExtension.class)
class VocabularyServiceTest {

    private static final Long TEACHER_ID = 10L;
    private static final Long STUDENT_ID = 20L;
    private static final Long SECOND_STUDENT_ID = 21L;
    private static final Long FOREIGN_STUDENT_ID = 99L;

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
    private Course course;

    @BeforeEach
    void setUp() {
        vocabularyService = new VocabularyService(lessonRepository, vocabularyRepository,
                userRepository, studentProfileRepository, new StudentAccessService(studentProfileRepository),
                new VocabularyMapper(new TeacherMapperImpl()));

        User teacher = User.builder().id(TEACHER_ID).build();
        course = Course.builder().id(5L).name("A2+ — B1").teacher(teacher).build();
        lesson = Lesson.builder()
                .id(1L)
                .title("Lesson 1. All Tenses")
                .course(course)
                .build();

        lenient().when(lessonRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(lesson));
        lenient().when(studentProfileRepository.findByTeacherId(TEACHER_ID))
                .thenReturn(List.of(studentProfile(STUDENT_ID), studentProfile(SECOND_STUDENT_ID)));
        lenient().when(userRepository.findActiveById(STUDENT_ID))
                .thenReturn(Optional.of(student(STUDENT_ID)));
        lenient().when(vocabularyRepository.save(any(Vocabulary.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    // ---------- создание словариков со страницы урока ----------

    @Test
    void create_bothBlocksEmpty_throwsInvalidRequest() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID, List.of(), List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("хотя бы один блок");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_onlyNewWords_savesIndividualVocabularyOfLessonCourseAndStudent() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe", "make up"), List.of());

        List<VocabularyResponse> response = vocabularyService.create(request, TEACHER_ID);

        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"));
        assertThat(response).hasSize(1);
        assertThat(response.get(0).getMode()).isEqualTo(VocabularyMode.NEW_WORDS);
        // В названии нет урока — курс и урок видны чипами в списке.
        assertThat(response.get(0).getTitle()).isEqualTo("New words | " + date);

        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        Vocabulary saved = captor.getValue();
        assertThat(saved.getMode()).isEqualTo(VocabularyMode.NEW_WORDS);
        assertThat(saved.getScope()).isEqualTo(VocabularyScope.INDIVIDUAL);
        assertThat(saved.getCourse()).isSameAs(course);
        assertThat(saved.getLesson()).isSameAs(lesson);
        assertThat(saved.getStudents()).extracting("id").containsExactly(STUDENT_ID);
        assertThat(saved.getCreatedBy().getId()).isEqualTo(TEACHER_ID);
        assertThat(saved.getWords()).extracting("word").containsExactly("believe", "make up");
        assertThat(saved.getWords()).extracting("sortOrder").containsExactly(1, 2);
    }

    @Test
    void create_wordsHaveNoTranscriptionAndTranslation() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID, List.of("believe"), List.of());

        vocabularyService.create(request, TEACHER_ID);

        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        assertThat(captor.getValue().getWords())
                .allSatisfy(word -> {
                    assertThat(word.getTranscription()).isNull();
                    assertThat(word.getTranslation()).isNull();
                });
    }

    @Test
    void create_bothBlocks_savesTwoSeparateVocabularies() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("believe"), List.of("bɪˈliːv"));

        List<VocabularyResponse> response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response).hasSize(2);
        assertThat(response).extracting("mode")
                .containsExactly(VocabularyMode.NEW_WORDS, VocabularyMode.PRONUNCIATION);
        verify(vocabularyRepository, times(2)).save(any(Vocabulary.class));
    }

    @Test
    void create_blankLinesDropped() {
        VocabularyCreateRequest request = new VocabularyCreateRequest(1L, STUDENT_ID,
                List.of("  believe  ", "   ", ""), List.of());

        List<VocabularyResponse> response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response).hasSize(1);
        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        assertThat(captor.getValue().getWords()).extracting("word").containsExactly("believe");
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

    // ---------- список ----------

    @Test
    void list_mapsWordCountsAndOwnStudents() {
        Vocabulary shared = vocabulary(1L, VocabularyScope.SHARED, "Unit 5", lesson);
        Vocabulary individual = vocabulary(2L, VocabularyScope.INDIVIDUAL, "Pronunciation", null);
        Vocabulary unassigned = vocabulary(3L, VocabularyScope.SHARED, "Topic: Travel", null);
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of(shared, individual, unassigned));
        when(vocabularyRepository.countWordsByVocabularyIds(List.of(1L, 2L, 3L)))
                .thenReturn(List.of(wordCount(1L, 45L), wordCount(2L, 23L)));
        when(vocabularyRepository.findAssignedStudents(List.of(1L, 2L, 3L), List.of(STUDENT_ID, SECOND_STUDENT_ID)))
                .thenReturn(List.of(assigned(1L, student(STUDENT_ID)), assigned(1L, student(SECOND_STUDENT_ID)),
                        assigned(2L, student(STUDENT_ID))));

        List<VocabularyListItemResponse> items = vocabularyService.list(TEACHER_ID, null, null, null);

        assertThat(items).extracting("id").containsExactly(1L, 2L, 3L);

        VocabularyListItemResponse sharedItem = items.get(0);
        assertThat(sharedItem.getTitle()).isEqualTo("Unit 5");
        assertThat(sharedItem.getScope()).isEqualTo(VocabularyScope.SHARED);
        assertThat(sharedItem.getCourseId()).isEqualTo(5L);
        assertThat(sharedItem.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(sharedItem.getLessonId()).isEqualTo(1L);
        assertThat(sharedItem.getLessonTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(sharedItem.getWordCount()).isEqualTo(45L);
        assertThat(sharedItem.getStudentCount()).isEqualTo(2L);
        assertThat(sharedItem.getStudent()).isNull();

        VocabularyListItemResponse individualItem = items.get(1);
        assertThat(individualItem.getScope()).isEqualTo(VocabularyScope.INDIVIDUAL);
        assertThat(individualItem.getLessonId()).isNull();
        assertThat(individualItem.getLessonTitle()).isNull();
        assertThat(individualItem.getWordCount()).isEqualTo(23L);
        assertThat(individualItem.getStudentCount()).isEqualTo(1L);
        assertThat(individualItem.getStudent().getId()).isEqualTo(STUDENT_ID);
        assertThat(individualItem.getStudent().getFirstName()).isEqualTo("Karina");
        assertThat(individualItem.getStudent().getLastName()).isEqualTo("Ivanova");

        VocabularyListItemResponse unassignedItem = items.get(2);
        assertThat(unassignedItem.getWordCount()).isZero();
        assertThat(unassignedItem.getStudentCount()).isZero();
        assertThat(unassignedItem.getStudent()).isNull();
    }

    @Test
    void list_newestLast() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class))).thenReturn(List.of());

        vocabularyService.list(TEACHER_ID, null, null, null);

        ArgumentCaptor<Sort> sortCaptor = ArgumentCaptor.forClass(Sort.class);
        verify(vocabularyRepository).findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), sortCaptor.capture());
        Sort sort = sortCaptor.getValue();
        assertThat(sort.getOrderFor("createdAt").isAscending()).isTrue();
        assertThat(sort.getOrderFor("id").isAscending()).isTrue();
    }

    @Test
    void list_emptyResult_skipsAggregateQueries() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class))).thenReturn(List.of());

        List<VocabularyListItemResponse> items = vocabularyService.list(TEACHER_ID, null, null, null);

        assertThat(items).isEmpty();
        verify(vocabularyRepository, never()).countWordsByVocabularyIds(anyList());
        verify(vocabularyRepository, never()).findAssignedStudents(anyList(), anyList());
    }

    @Test
    void list_teacherWithoutStudents_zeroCountsAndNoStudent() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of(vocabulary(2L, VocabularyScope.INDIVIDUAL, "Pronunciation", null)));
        when(vocabularyRepository.countWordsByVocabularyIds(List.of(2L))).thenReturn(List.of(wordCount(2L, 5L)));
        when(studentProfileRepository.findByTeacherId(TEACHER_ID)).thenReturn(List.of());

        List<VocabularyListItemResponse> items = vocabularyService.list(TEACHER_ID, null, null, null);

        assertThat(items).hasSize(1);
        assertThat(items.get(0).getWordCount()).isEqualTo(5L);
        assertThat(items.get(0).getStudentCount()).isZero();
        assertThat(items.get(0).getStudent()).isNull();
        verify(vocabularyRepository, never()).findAssignedStudents(anyList(), anyList());
    }

    @Test
    void list_studentFilter_notOwnedStudent_throwsAccessDenied() {
        assertThatThrownBy(() -> vocabularyService.list(TEACHER_ID, null, null, FOREIGN_STUDENT_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("не привязан");
        verify(vocabularyRepository, never()).findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class));
    }

    @Test
    void list_admin_countsAllStudentsAndSkipsOwnershipCheck() {
        authenticateAsAdmin();
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of(vocabulary(1L, VocabularyScope.SHARED, "Unit 5", lesson)));
        when(vocabularyRepository.countWordsByVocabularyIds(List.of(1L))).thenReturn(List.of());
        when(studentProfileRepository.findAll())
                .thenReturn(List.of(studentProfile(FOREIGN_STUDENT_ID)));
        when(vocabularyRepository.findAssignedStudents(List.of(1L), List.of(FOREIGN_STUDENT_ID)))
                .thenReturn(List.of(assigned(1L, student(FOREIGN_STUDENT_ID))));

        List<VocabularyListItemResponse> items =
                vocabularyService.list(TEACHER_ID, VocabularyScope.SHARED, 5L, FOREIGN_STUDENT_ID);

        assertThat(items).hasSize(1);
        assertThat(items.get(0).getStudentCount()).isEqualTo(1L);
        verify(studentProfileRepository, never()).findByTeacherId(any());
    }

    private static Vocabulary vocabulary(Long id, VocabularyScope scope, String title, Lesson vocabLesson) {
        return Vocabulary.builder()
                .id(id)
                .course(Course.builder().id(5L).name("A2+ — B1").build())
                .lesson(vocabLesson)
                .mode(VocabularyMode.NEW_WORDS)
                .scope(scope)
                .title(title)
                .build();
    }

    private static User student(Long id) {
        return User.builder().id(id).role(UserRole.STUDENT)
                .userName("student" + id)
                .firstName("Karina")
                .lastName("Ivanova")
                .email("student" + id + "@example.com")
                .build();
    }

    private static StudentProfile studentProfile(Long studentId) {
        return StudentProfile.builder()
                .user(User.builder().id(studentId).role(UserRole.STUDENT).build())
                .teacher(User.builder().id(TEACHER_ID).build())
                .build();
    }

    private static VocabularyWordCount wordCount(Long vocabularyId, Long count) {
        return new VocabularyWordCount() {
            @Override
            public Long getVocabularyId() {
                return vocabularyId;
            }

            @Override
            public Long getWordCount() {
                return count;
            }
        };
    }

    private static VocabularyAssignedStudent assigned(Long vocabularyId, User student) {
        return new VocabularyAssignedStudent() {
            @Override
            public Long getVocabularyId() {
                return vocabularyId;
            }

            @Override
            public User getStudent() {
                return student;
            }
        };
    }

    private static void authenticateAsAdmin() {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "admin", "n/a", List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }
}
