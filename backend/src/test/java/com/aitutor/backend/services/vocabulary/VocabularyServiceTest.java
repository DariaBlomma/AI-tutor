package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyDetailResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularySaveRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyWordRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.mappers.teacher.TeacherMapperImpl;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptWordRepository;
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
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Словари: создание (курс/урок, правило «индивидуальному ровно один ученик», свои ученики,
 * автотитул), чтение и обновление (видимость, правит только автор, админ — любой) и список
 * (счётчики слов и своих учеников, ученик индивидуального словаря, «свой ученик» в фильтре, админ).
 * Видимость общих/индивидуальных в списке — в VocabularySpecificationsTest.
 */
@ExtendWith(MockitoExtension.class)
class VocabularyServiceTest {

    private static final Long TEACHER_ID = 10L;
    private static final Long STUDENT_ID = 20L;
    private static final Long SECOND_STUDENT_ID = 21L;
    private static final Long STUDENT_OUT_OF_COURSE_ID = 22L;
    private static final Long FOREIGN_STUDENT_ID = 99L;
    private static final Long COURSE_ID = 5L;
    private static final Long LESSON_ID = 1L;
    private static final Long VOCABULARY_ID = 100L;

    @Mock
    private LessonRepository lessonRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private VocabularyRepository vocabularyRepository;
    @Mock
    private VocabularyAttemptRepository attemptRepository;
    @Mock
    private VocabularyAttemptWordRepository attemptWordRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;

    private VocabularyService vocabularyService;

    private Course course;
    private Lesson lesson;

    @BeforeEach
    void setUp() {
        vocabularyService = new VocabularyService(lessonRepository, courseRepository, vocabularyRepository,
                attemptRepository, attemptWordRepository, userRepository, studentProfileRepository,
                new StudentAccessService(studentProfileRepository), new VocabularyMapper(new TeacherMapperImpl()));

        User teacher = User.builder().id(TEACHER_ID).role(UserRole.TEACHER).build();
        course = Course.builder().id(COURSE_ID).name("A2+ — B1").teacher(teacher).build();
        lesson = Lesson.builder()
                .id(LESSON_ID)
                .title("Lesson 1. All Tenses")
                .course(course)
                .build();

        lenient().when(userRepository.findActiveById(TEACHER_ID)).thenReturn(Optional.of(teacher));
        lenient().when(lessonRepository.findByIdAndDeletedAtIsNull(LESSON_ID)).thenReturn(Optional.of(lesson));
        lenient().when(courseRepository.findByIdAndDeletedAtIsNull(COURSE_ID)).thenReturn(Optional.of(course));
        // В курсе словаря — два первых ученика; третий принадлежит учителю, но курс не посещает.
        course.getStudents().add(student(STUDENT_ID));
        course.getStudents().add(student(SECOND_STUDENT_ID));
        lenient().when(studentProfileRepository.findByTeacherId(TEACHER_ID))
                .thenReturn(List.of(studentProfile(STUDENT_ID), studentProfile(SECOND_STUDENT_ID),
                        studentProfile(STUDENT_OUT_OF_COURSE_ID)));
        lenient().when(userRepository.findActiveById(STUDENT_ID))
                .thenReturn(Optional.of(student(STUDENT_ID)));
        lenient().when(userRepository.findActiveById(SECOND_STUDENT_ID))
                .thenReturn(Optional.of(student(SECOND_STUDENT_ID)));
        lenient().when(vocabularyRepository.save(any(Vocabulary.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    // ---------- создание ----------

    @Test
    void create_fullForm_savesSharedVocabularyWithWordsAndStudents() {
        VocabularySaveRequest request = saveRequest("Unit 5 - Food & Drinks", VocabularyScope.SHARED,
                COURSE_ID, LESSON_ID, List.of(STUDENT_ID, SECOND_STUDENT_ID));

        VocabularyDetailResponse response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response.getTitle()).isEqualTo("Unit 5 - Food & Drinks");
        assertThat(response.getScope()).isEqualTo(VocabularyScope.SHARED);
        assertThat(response.getMode()).isEqualTo(VocabularyMode.NEW_WORDS);
        assertThat(response.getCourseId()).isEqualTo(COURSE_ID);
        assertThat(response.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(response.getLessonId()).isEqualTo(LESSON_ID);
        assertThat(response.getLessonTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(response.getStudents()).extracting("id").containsExactly(STUDENT_ID, SECOND_STUDENT_ID);
        assertThat(response.getWords()).hasSize(VocabularyService.NEW_WORDS_MIN_SIZE);
        assertThat(response.getWords().get(0).getWord()).isEqualTo("to be fond of");
        assertThat(response.getWords().get(0).getTranscription()).isEqualTo("[biː fɒnd ɒv]");
        assertThat(response.getWords().get(0).getTranslation()).isEqualTo("питать слабость к");
        assertThat(response.getWords().get(1).getSortOrder()).isEqualTo(2);
        assertThat(response.getWords().get(7).getSortOrder()).isEqualTo(8);

        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        Vocabulary saved = captor.getValue();
        assertThat(saved.getCourse()).isSameAs(course);
        assertThat(saved.getLesson()).isSameAs(lesson);
        assertThat(saved.getCreatedBy().getId()).isEqualTo(TEACHER_ID);
        assertThat(saved.getStudents()).extracting("id").containsExactlyInAnyOrder(STUDENT_ID, SECOND_STUDENT_ID);
    }

    @Test
    void create_blankTitle_autoTitleByModeWithoutLessonName() {
        VocabularySaveRequest request = saveRequest("   ", VocabularyScope.INDIVIDUAL,
                null, LESSON_ID, List.of(STUDENT_ID));
        request.setMode(VocabularyMode.PRONUNCIATION);

        VocabularyDetailResponse response = vocabularyService.create(request, TEACHER_ID);

        String date = LocalDate.now().format(DateTimeFormatter.ofPattern("dd.MM.yyyy"));
        assertThat(response.getTitle()).isEqualTo("Pronunciation | " + date);
    }

    @Test
    void create_lessonWithoutCourse_courseTakenFromLesson() {
        VocabularySaveRequest request = saveRequest(null, VocabularyScope.INDIVIDUAL,
                null, LESSON_ID, List.of(STUDENT_ID));

        VocabularyDetailResponse response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response.getCourseId()).isEqualTo(COURSE_ID);
        assertThat(response.getLessonId()).isEqualTo(LESSON_ID);
    }

    @Test
    void create_noLessonAndNoCourse_throwsInvalidRequest() {
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, null, null, List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Выберите курс");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_lessonFromAnotherCourse_throwsInvalidRequest() {
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED,
                77L, LESSON_ID, List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("не из выбранного курса");
    }

    @Test
    void create_unknownLesson_throwsNotFound() {
        when(lessonRepository.findByIdAndDeletedAtIsNull(LESSON_ID)).thenReturn(Optional.empty());
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, LESSON_ID, List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Урок не найден");
    }

    @Test
    void create_unknownCourse_throwsNotFound() {
        when(courseRepository.findByIdAndDeletedAtIsNull(COURSE_ID)).thenReturn(Optional.empty());
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, List.of());

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Курс не найден");
    }

    @Test
    void create_individual_needsExactlyOneStudent() {
        assertThatThrownBy(() -> vocabularyService.create(
                saveRequest("T", VocabularyScope.INDIVIDUAL, COURSE_ID, null, List.of()), TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("ровно одному ученику");
        assertThatThrownBy(() -> vocabularyService.create(
                saveRequest("T", VocabularyScope.INDIVIDUAL, COURSE_ID, null, List.of(STUDENT_ID, SECOND_STUDENT_ID)),
                TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("ровно одному ученику");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_shared_withoutStudents_allowed() {
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, null);

        VocabularyDetailResponse response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response.getStudents()).isEmpty();
    }

    @Test
    void create_newWords_fewerThanEightRows_throwsInvalidRequest() {
        // Перед вписыванием — мэтчинг знакомства, варианты собираются из словаря: меньше 8 слов нельзя.
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, List.of());
        request.setWords(defaultWords().subList(0, VocabularyService.NEW_WORDS_MIN_SIZE - 1));

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("не меньше 8 слов");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void update_newWords_fewerThanEightRows_throwsInvalidRequest() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        VocabularySaveRequest request = saveRequestWithWords("T", List.of(
                new VocabularyWordRequest(101L, "believe", "[bɪˈliːv]", "верить"),
                new VocabularyWordRequest(102L, "make up", "[meɪk ʌp]", "выдумывать")));
        request.setMode(VocabularyMode.NEW_WORDS);

        assertThatThrownBy(() -> vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("не меньше 8 слов");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_pronunciation_fewerThanEightRows_allowed() {
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, List.of());
        request.setMode(VocabularyMode.PRONUNCIATION);

        VocabularyDetailResponse response = vocabularyService.create(request, TEACHER_ID);

        assertThat(response.getWords()).hasSize(VocabularyService.NEW_WORDS_MIN_SIZE);
    }

    @Test
    void create_studentNotOwned_throwsAccessDenied() {
        when(studentProfileRepository.findByTeacherId(TEACHER_ID)).thenReturn(List.of());
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, List.of(STUDENT_ID));

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("не привязан");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_studentNotFound_throwsInvalidRequest() {
        when(userRepository.findActiveById(STUDENT_ID)).thenReturn(Optional.empty());
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.INDIVIDUAL, COURSE_ID, null, List.of(STUDENT_ID));

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Ученик не найден");
    }

    @Test
    void create_studentNotInCourse_throwsInvalidRequest() {
        when(userRepository.findActiveById(STUDENT_OUT_OF_COURSE_ID))
                .thenReturn(Optional.of(student(STUDENT_OUT_OF_COURSE_ID)));
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null,
                List.of(STUDENT_OUT_OF_COURSE_ID));

        assertThatThrownBy(() -> vocabularyService.create(request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("не состоит в курсе");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void create_duplicateStudentIds_savedOnce() {
        VocabularySaveRequest request = saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null,
                List.of(STUDENT_ID, STUDENT_ID));

        vocabularyService.create(request, TEACHER_ID);

        ArgumentCaptor<Vocabulary> captor = ArgumentCaptor.forClass(Vocabulary.class);
        verify(vocabularyRepository).save(captor.capture());
        assertThat(captor.getValue().getStudents()).hasSize(1);
    }

    // ---------- чтение и обновление ----------

    @Test
    void getDetail_ownDictionary_returnsWordsAndStudents() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existingVocabulary()));

        VocabularyDetailResponse response = vocabularyService.getDetail(VOCABULARY_ID, TEACHER_ID);

        assertThat(response.getId()).isEqualTo(VOCABULARY_ID);
        assertThat(response.getWords()).extracting("word").containsExactly("believe", "make up");
        assertThat(response.getStudents()).extracting("id").containsExactly(STUDENT_ID);
    }

    @Test
    void getDetail_foreignIndividual_throwsNotFound() {
        Vocabulary foreign = existingVocabulary();
        foreign.setCreatedBy(User.builder().id(99L).build());
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> vocabularyService.getDetail(VOCABULARY_ID, TEACHER_ID))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Словарь не найден");
    }

    @Test
    void getDetail_foreignShared_visible() {
        Vocabulary foreign = existingVocabulary();
        foreign.setScope(VocabularyScope.SHARED);
        foreign.setCreatedBy(User.builder().id(99L).build());
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(foreign));

        assertThat(vocabularyService.getDetail(VOCABULARY_ID, TEACHER_ID).getId()).isEqualTo(VOCABULARY_ID);
    }

    @Test
    void update_author_replacesFieldsWordsAndStudents() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        Lesson otherLesson = Lesson.builder().id(2L).title("Lesson 2").course(course).build();
        when(lessonRepository.findByIdAndDeletedAtIsNull(2L)).thenReturn(Optional.of(otherLesson));
        VocabularySaveRequest request = saveRequest("Renamed", VocabularyScope.SHARED, COURSE_ID, 2L,
                List.of(SECOND_STUDENT_ID));
        request.setMode(VocabularyMode.PRONUNCIATION);

        VocabularyDetailResponse response = vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID);

        assertThat(response.getTitle()).isEqualTo("Renamed");
        assertThat(response.getScope()).isEqualTo(VocabularyScope.SHARED);
        assertThat(response.getMode()).isEqualTo(VocabularyMode.PRONUNCIATION);
        assertThat(response.getLessonId()).isEqualTo(2L);
        assertThat(response.getStudents()).extracting("id").containsExactly(SECOND_STUDENT_ID);
        assertThat(response.getWords()).hasSize(VocabularyService.NEW_WORDS_MIN_SIZE);
        assertThat(response.getWords().get(0).getWord()).isEqualTo("to be fond of");
        assertThat(response.getWords().get(1).getWord()).isEqualTo("a glass of water");
        assertThat(response.getWords()).extracting("sortOrder").containsExactly(1, 2, 3, 4, 5, 6, 7, 8);
        // Автор не меняется при обновлении.
        assertThat(existing.getCreatedBy().getId()).isEqualTo(TEACHER_ID);
        verify(vocabularyRepository).save(existing);
    }

    @Test
    void update_rowsKeepTheirRecordsById_andNewRowAppends() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        VocabularyWord believe = existing.getWords().get(0);
        VocabularyWord makeUp = existing.getWords().get(1);
        VocabularySaveRequest request = saveRequestWithWords("Renamed", List.of(
                new VocabularyWordRequest(102L, "make up", "[meɪk ʌp]", "выдумывать"),
                new VocabularyWordRequest(101L, " believe ", "[bɪˈliːv]", "верить"),
                new VocabularyWordRequest(null, "a glass of water", "[ə ɡlɑːs əv ˈwɔː.tə]", "стакан воды")));

        vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID);

        // Строка с id — та же запись (прогресс учеников при ней) в порядке запроса; без id — новое слово.
        assertThat(existing.getWords()).hasSize(3);
        assertThat(existing.getWords().get(0)).isSameAs(makeUp);
        assertThat(existing.getWords().get(0).getSortOrder()).isEqualTo(1);
        assertThat(existing.getWords().get(1)).isSameAs(believe);
        assertThat(existing.getWords().get(1).getSortOrder()).isEqualTo(2);
        assertThat(existing.getWords().get(2).getWord()).isEqualTo("a glass of water");
        assertThat(existing.getWords().get(2).getSortOrder()).isEqualTo(3);
    }

    @Test
    void update_editedRow_staysSameRecordWhateverTheChange() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        VocabularyWord believe = existing.getWords().get(0);
        VocabularySaveRequest request = saveRequestWithWords("T", List.of(
                new VocabularyWordRequest(101L, "make up one's mind", "[meɪk ʌp wʌnz maɪnd]", "решиться"),
                new VocabularyWordRequest(102L, "make up", "[meɪk ʌp]", "выдумывать")));

        vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID);

        // Правка строки — та же запись (прогресс сохраняется), даже если менялось всё.
        assertThat(existing.getWords()).hasSize(2);
        assertThat(existing.getWords().get(0)).isSameAs(believe);
        assertThat(existing.getWords().get(0).getWord()).isEqualTo("make up one's mind");
        assertThat(existing.getWords().get(0).getTranslation()).isEqualTo("решиться");
    }

    @Test
    void update_removedRow_deletesPhysicallyAndRecalculatesTotals() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        when(attemptWordRepository.findAttemptIdsByWordIds(List.of(102L))).thenReturn(List.of(500L));
        when(attemptRepository.recalculateTotals(List.of(500L))).thenReturn(1);
        VocabularySaveRequest request = saveRequestWithWords("T", List.of(
                new VocabularyWordRequest(101L, "believe", "[bɪˈliːv]", "верить")));

        vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID);

        // Пропавший id — строка удалена физически; итоги попыток с её ответами пересчитаны.
        assertThat(existing.getWords()).hasSize(1);
        assertThat(existing.getWords().get(0).getId()).isEqualTo(101L);
        verify(vocabularyRepository).saveAndFlush(existing);
        verify(attemptRepository).recalculateTotals(List.of(500L));
    }

    @Test
    void update_nullableTextFields_savedAsEmpty() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        // Прод-данные: строки созданы до появления транскрипции и перевода — null в запросе.
        VocabularySaveRequest request = saveRequestWithWords("T", List.of(
                new VocabularyWordRequest(101L, "believe", null, null)));

        vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID);

        assertThat(existing.getWords().get(0).getTranscription()).isEmpty();
        assertThat(existing.getWords().get(0).getTranslation()).isEmpty();
    }

    @Test
    void update_unknownWordId_throwsInvalidRequest() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        VocabularySaveRequest request = saveRequestWithWords("T", List.of(
                new VocabularyWordRequest(999L, "believe", "[bɪˈliːv]", "верить")));

        assertThatThrownBy(() -> vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("не существует");
    }

    @Test
    void update_duplicateRowsInRequest_becomeSeparateRows() {
        Vocabulary existing = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(existing));
        VocabularySaveRequest request = saveRequestWithWords("T", List.of(
                new VocabularyWordRequest(null, "believe", "[bɪˈliːv]", "верить"),
                new VocabularyWordRequest(null, "believe", "[bɪˈliːv]", "верить")));

        vocabularyService.update(VOCABULARY_ID, request, TEACHER_ID);

        // Одна entity не может лежать в коллекции дважды — две новые строки, две записи.
        assertThat(existing.getWords()).hasSize(2);
        assertThat(existing.getWords().get(0)).isNotSameAs(existing.getWords().get(1));
        assertThat(existing.getWords().get(1).getWord()).isEqualTo("believe");
    }

    @Test
    void update_foreignDictionary_throwsAccessDenied() {
        Vocabulary foreign = existingVocabulary();
        foreign.setScope(VocabularyScope.SHARED);
        foreign.setCreatedBy(User.builder().id(99L).build());
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> vocabularyService.update(VOCABULARY_ID,
                saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, List.of()), TEACHER_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("другим учителем");
        verify(vocabularyRepository, never()).save(any(Vocabulary.class));
    }

    @Test
    void update_admin_canEditForeignDictionary() {
        authenticateAsAdmin();
        Vocabulary foreign = existingVocabulary();
        foreign.setCreatedBy(User.builder().id(99L).build());
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(foreign));

        vocabularyService.update(VOCABULARY_ID,
                saveRequest("By admin", VocabularyScope.SHARED, COURSE_ID, null, List.of()), TEACHER_ID);

        verify(vocabularyRepository).save(foreign);
        assertThat(foreign.getTitle()).isEqualTo("By admin");
    }

    @Test
    void update_unknownVocabulary_throwsNotFound() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vocabularyService.update(VOCABULARY_ID,
                saveRequest("T", VocabularyScope.SHARED, COURSE_ID, null, List.of()), TEACHER_ID))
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
        when(vocabularyRepository.findAssignedStudents(List.of(1L, 2L, 3L),
                List.of(STUDENT_ID, SECOND_STUDENT_ID, STUDENT_OUT_OF_COURSE_ID)))
                .thenReturn(List.of(assigned(1L, student(STUDENT_ID)), assigned(1L, student(SECOND_STUDENT_ID)),
                        assigned(2L, student(STUDENT_ID))));

        List<VocabularyListItemResponse> items = vocabularyService.list(TEACHER_ID, null, null, null, null);

        assertThat(items).extracting("id").containsExactly(1L, 2L, 3L);

        VocabularyListItemResponse sharedItem = items.get(0);
        assertThat(sharedItem.getTitle()).isEqualTo("Unit 5");
        assertThat(sharedItem.getScope()).isEqualTo(VocabularyScope.SHARED);
        assertThat(sharedItem.getCreatedById()).isEqualTo(TEACHER_ID);
        assertThat(sharedItem.getCourseId()).isEqualTo(COURSE_ID);
        assertThat(sharedItem.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(sharedItem.getLessonId()).isEqualTo(LESSON_ID);
        assertThat(sharedItem.getLessonTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(sharedItem.getWordCount()).isEqualTo(45L);
        assertThat(sharedItem.getStudents()).extracting("id").containsExactly(STUDENT_ID, SECOND_STUDENT_ID);

        VocabularyListItemResponse individualItem = items.get(1);
        assertThat(individualItem.getScope()).isEqualTo(VocabularyScope.INDIVIDUAL);
        assertThat(individualItem.getLessonId()).isNull();
        assertThat(individualItem.getLessonTitle()).isNull();
        assertThat(individualItem.getWordCount()).isEqualTo(23L);
        assertThat(individualItem.getStudents()).extracting("id").containsExactly(STUDENT_ID);
        assertThat(individualItem.getStudents().get(0).getFirstName()).isEqualTo("Karina");
        assertThat(individualItem.getStudents().get(0).getLastName()).isEqualTo("Ivanova");

        VocabularyListItemResponse unassignedItem = items.get(2);
        assertThat(unassignedItem.getWordCount()).isZero();
        assertThat(unassignedItem.getStudents()).isEmpty();
    }

    @Test
    void list_newestLast() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of());

        vocabularyService.list(TEACHER_ID, null, null, null, null);

        ArgumentCaptor<Sort> sortCaptor = ArgumentCaptor.forClass(Sort.class);
        verify(vocabularyRepository).findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), sortCaptor.capture());
        Sort sort = sortCaptor.getValue();
        assertThat(sort.getOrderFor("createdAt").isAscending()).isTrue();
        assertThat(sort.getOrderFor("id").isAscending()).isTrue();
    }

    @Test
    void list_emptyResult_skipsAggregateQueries() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of());

        List<VocabularyListItemResponse> items = vocabularyService.list(TEACHER_ID, null, null, null, null);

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

        List<VocabularyListItemResponse> items = vocabularyService.list(TEACHER_ID, null, null, null, null);

        assertThat(items).hasSize(1);
        assertThat(items.get(0).getWordCount()).isEqualTo(5L);
        assertThat(items.get(0).getStudents()).isEmpty();
        verify(vocabularyRepository, never()).findAssignedStudents(anyList(), anyList());
    }

    @Test
    void list_studentFilter_notOwnedStudent_throwsAccessDenied() {
        assertThatThrownBy(() -> vocabularyService.list(TEACHER_ID, null, null, null, FOREIGN_STUDENT_ID))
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
                vocabularyService.list(TEACHER_ID, VocabularyScope.SHARED, null, COURSE_ID, FOREIGN_STUDENT_ID);

        assertThat(items).hasSize(1);
        assertThat(items.get(0).getStudents()).extracting("id").containsExactly(FOREIGN_STUDENT_ID);
        verify(studentProfileRepository, never()).findByTeacherId(any());
    }

    // ---------- удаление ----------

    @Test
    void delete_ownIndividual_deletesVocabulary() {
        Vocabulary individual = existingVocabulary();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(individual));

        vocabularyService.delete(VOCABULARY_ID, TEACHER_ID);

        verify(vocabularyRepository).delete(individual);
    }

    @Test
    void delete_sharedByTeacher_throwsAccessDenied() {
        Vocabulary shared = existingVocabulary();
        shared.setScope(VocabularyScope.SHARED);
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(shared));

        assertThatThrownBy(() -> vocabularyService.delete(VOCABULARY_ID, TEACHER_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("индивидуальные");
        verify(vocabularyRepository, never()).delete(any(Vocabulary.class));
    }

    @Test
    void delete_foreignIndividual_throwsNotFound() {
        Vocabulary foreign = existingVocabulary();
        foreign.setCreatedBy(User.builder().id(99L).build());
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> vocabularyService.delete(VOCABULARY_ID, TEACHER_ID))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Словарь не найден");
        verify(vocabularyRepository, never()).delete(any(Vocabulary.class));
    }

    @Test
    void delete_sharedByAdmin_allowed() {
        authenticateAsAdmin();
        Vocabulary shared = existingVocabulary();
        shared.setScope(VocabularyScope.SHARED);
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(shared));

        vocabularyService.delete(VOCABULARY_ID, TEACHER_ID);

        verify(vocabularyRepository).delete(shared);
    }

    @Test
    void deleteForStudent_teacher_deletesFoundIndividuals() {
        List<Vocabulary> found = List.of(
                vocabulary(1L, VocabularyScope.INDIVIDUAL, "a", null),
                vocabulary(2L, VocabularyScope.INDIVIDUAL, "b", null));
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any())).thenReturn(found);
        when(vocabularyRepository.deleteAllByIds(List.of(1L, 2L))).thenReturn(2);

        int deleted = vocabularyService.deleteForStudent(STUDENT_ID, TEACHER_ID);

        assertThat(deleted).isEqualTo(2);
        verify(vocabularyRepository).deleteAllByIds(List.of(1L, 2L));
    }

    @Test
    void deleteForCourse_teacher_throwsAccessDenied() {
        assertThatThrownBy(() -> vocabularyService.deleteForCourse(COURSE_ID))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("админ");
        verify(vocabularyRepository, never()).deleteAllByIds(anyList());
    }

    @Test
    void deleteForCourse_admin_deletesAllCourseDictionaries() {
        authenticateAsAdmin();
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any()))
                .thenReturn(List.of(vocabulary(3L, VocabularyScope.SHARED, "c", null)));
        when(vocabularyRepository.deleteAllByIds(List.of(3L))).thenReturn(1);

        assertThat(vocabularyService.deleteForCourse(COURSE_ID)).isEqualTo(1);
        verify(vocabularyRepository).deleteAllByIds(List.of(3L));
    }

    // ---------- helpers ----------

    private static VocabularySaveRequest saveRequest(String title, VocabularyScope scope, Long courseId,
                                                     Long lessonId, List<Long> studentIds) {
        return new VocabularySaveRequest(title, scope, VocabularyMode.NEW_WORDS, courseId, lessonId, studentIds,
                defaultWords());
    }

    /** Общий словарь без урока и учеников с заданными строками слов. Вид «Произношение» — без лимита
     *  8 слов: механика строк слов не зависит от вида словаря. */
    private static VocabularySaveRequest saveRequestWithWords(String title, List<VocabularyWordRequest> words) {
        return new VocabularySaveRequest(title, VocabularyScope.SHARED, VocabularyMode.PRONUNCIATION,
                COURSE_ID, null, List.of(), words);
    }

    /** 8 строк — минимум словаря «Новые слова» (мэтчинг знакомства); первые две — с содержанием под ассерты. */
    private static List<VocabularyWordRequest> defaultWords() {
        List<VocabularyWordRequest> words = new ArrayList<>(List.of(
                new VocabularyWordRequest(null, "  to be fond of ", " [biː fɒnd ɒv] ", " питать слабость к "),
                new VocabularyWordRequest(null, "a glass of water", "[ə ɡlɑːs əv ˈwɔː.tə]", "стакан воды")));
        for (int i = 3; i <= VocabularyService.NEW_WORDS_MIN_SIZE; i++) {
            words.add(new VocabularyWordRequest(null, "word " + i, "[w" + i + "]", "слово " + i));
        }
        return List.copyOf(words);
    }

    private static Vocabulary existingVocabulary() {
        Vocabulary vocabulary = Vocabulary.builder()
                .id(VOCABULARY_ID)
                .course(Course.builder().id(COURSE_ID).name("A2+ — B1").build())
                .mode(VocabularyMode.NEW_WORDS)
                .scope(VocabularyScope.INDIVIDUAL)
                .title("Old title")
                .createdBy(User.builder().id(TEACHER_ID).build())
                .build();
        vocabulary.getStudents().add(User.builder().id(STUDENT_ID).role(UserRole.STUDENT).build());
        vocabulary.getWords().add(VocabularyWord.builder()
                .id(101L).vocabulary(vocabulary).word("believe").transcription("[bɪˈliːv]").translation("верить")
                .sortOrder(1).build());
        vocabulary.getWords().add(VocabularyWord.builder()
                .id(102L).vocabulary(vocabulary).word("make up").transcription("[meɪk ʌp]").translation("выдумывать")
                .sortOrder(2).build());
        return vocabulary;
    }

    private static Vocabulary vocabulary(Long id, VocabularyScope scope, String title, Lesson vocabLesson) {
        return Vocabulary.builder()
                .id(id)
                .course(Course.builder().id(COURSE_ID).name("A2+ — B1").build())
                .lesson(vocabLesson)
                .mode(VocabularyMode.NEW_WORDS)
                .scope(scope)
                .title(title)
                .createdBy(User.builder().id(TEACHER_ID).build())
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
