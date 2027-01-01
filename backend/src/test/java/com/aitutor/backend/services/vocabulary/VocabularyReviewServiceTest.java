package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyReviewAttemptResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewMarkRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewMarkResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyAttemptWord;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyAttemptKind;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Проверка «Произношения» учителем: старейшая попытка на проверке (аудио и тексты из словаря),
 * отметки верно/неверно (правок нет), завершение проверки с прогрессом ученика.
 */
@ExtendWith(MockitoExtension.class)
class VocabularyReviewServiceTest {

    private static final Long TEACHER_ID = 10L;
    private static final Long STUDENT_ID = 20L;
    private static final Long VOCABULARY_ID = 100L;
    private static final Long ATTEMPT_ID = 500L;
    /** id строки словаря = id строки ответа попытки (в тестах совпадают). */
    private static final Long FIRST_ROW_ID = 1L;
    private static final Long SECOND_ROW_ID = 2L;

    @Mock
    private VocabularyRepository vocabularyRepository;
    @Mock
    private VocabularyAttemptRepository attemptRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private StudentAccessService studentAccessService;
    @Mock
    private VocabularyTrainingService trainingService;

    private VocabularyReviewService reviewService;
    private Vocabulary pronunciationVocabulary;

    @BeforeEach
    void setUp() {
        reviewService = new VocabularyReviewService(vocabularyRepository, attemptRepository, userRepository,
                studentAccessService, trainingService);
        pronunciationVocabulary = pronunciationVocabulary(
                dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить"),
                dictionaryWord(SECOND_ROW_ID, "make up", "[meɪk ʌp]", "выдумывать"));
    }

    // ---------- очередь ----------

    @Test
    void startOrResume_returnsOldestPendingAttemptWithRecordings() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(pronunciationVocabulary));
        VocabularyAttempt pending = attempt(VocabularyAttemptStatus.PENDING_REVIEW, FIRST_ROW_ID, SECOND_ROW_ID);
        when(attemptRepository.findFirstByVocabularyIdAndStudentIdAndStatusOrderByStartedAtAsc(
                VOCABULARY_ID, STUDENT_ID, VocabularyAttemptStatus.PENDING_REVIEW))
                .thenReturn(Optional.of(pending));
        when(userRepository.findActiveById(STUDENT_ID)).thenReturn(Optional.of(student()));

        VocabularyReviewAttemptResponse response = reviewService.startOrResume(TEACHER_ID, VOCABULARY_ID, STUDENT_ID);

        assertThat(response.getAttemptId()).isEqualTo(ATTEMPT_ID);
        assertThat(response.getStudentId()).isEqualTo(STUDENT_ID);
        assertThat(response.getStudentName()).isEqualTo("Karina Ivanova");
        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.PENDING_REVIEW);
        assertThat(response.getVocabularyTitle()).isEqualTo("Pronunciation | 01.01.2027");
        assertThat(response.getWords()).hasSize(2);
        assertThat(response.getWords().get(0).getWord()).isEqualTo("believe");
        assertThat(response.getWords().get(0).getTranscription()).isEqualTo("[bɪˈliːv]");
        assertThat(response.getWords().get(0).getIsCorrect()).isNull();
        verify(studentAccessService).assertTeacherOwnsStudent(TEACHER_ID, STUDENT_ID);
    }

    @Test
    void startOrResume_nothingToReview_throwsInvalidRequest() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(pronunciationVocabulary));
        when(attemptRepository.findFirstByVocabularyIdAndStudentIdAndStatusOrderByStartedAtAsc(
                VOCABULARY_ID, STUDENT_ID, VocabularyAttemptStatus.PENDING_REVIEW))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> reviewService.startOrResume(TEACHER_ID, VOCABULARY_ID, STUDENT_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage(VocabularyReviewService.NOTHING_TO_REVIEW_MESSAGE);
    }

    @Test
    void startOrResume_unknownVocabulary_throwsNotFound() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reviewService.startOrResume(TEACHER_ID, VOCABULARY_ID, STUDENT_ID))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(studentAccessService, never()).assertTeacherOwnsStudent(TEACHER_ID, STUDENT_ID);
    }

    @Test
    void startOrResume_foreignStudent_throwsAccessDenied() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(pronunciationVocabulary));
        doThrow(new AccessDeniedException("не привязан"))
                .when(studentAccessService).assertTeacherOwnsStudent(TEACHER_ID, STUDENT_ID);

        assertThatThrownBy(() -> reviewService.startOrResume(TEACHER_ID, VOCABULARY_ID, STUDENT_ID))
                .isInstanceOf(AccessDeniedException.class);
    }

    // ---------- отметка ----------

    @Test
    void mark_savesVerdictWithoutFinishing() {
        VocabularyAttempt pending = attempt(VocabularyAttemptStatus.PENDING_REVIEW, FIRST_ROW_ID, SECOND_ROW_ID);
        when(attemptRepository.findById(ATTEMPT_ID)).thenReturn(Optional.of(pending));

        VocabularyReviewMarkResponse response = reviewService.mark(TEACHER_ID, ATTEMPT_ID,
                new VocabularyReviewMarkRequest(FIRST_ROW_ID, true));

        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.PENDING_REVIEW);
        assertThat(response.getIsCorrect()).isTrue();
        assertThat(response.getCorrectWords()).isNull();
        assertThat(pending.getWords().get(0).getIsCorrect()).isTrue();
        assertThat(pending.getCompletedAt()).isNull();
        verify(trainingService, never()).applyReviewProgress(any(), any(), any());
    }

    @Test
    void mark_lastWord_completesAndMovesProgress() {
        VocabularyAttempt pending = attempt(VocabularyAttemptStatus.PENDING_REVIEW, FIRST_ROW_ID, SECOND_ROW_ID);
        pending.getWords().get(0).setIsCorrect(true);
        when(attemptRepository.findById(ATTEMPT_ID)).thenReturn(Optional.of(pending));

        VocabularyReviewMarkResponse response = reviewService.mark(TEACHER_ID, ATTEMPT_ID,
                new VocabularyReviewMarkRequest(SECOND_ROW_ID, false));

        // Последний отмеченный слов завершает проверку: итог, кто и когда, прогресс ученика.
        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.COMPLETED);
        assertThat(response.getIsCorrect()).isFalse();
        assertThat(response.getCorrectWords()).isEqualTo(1);
        assertThat(pending.getCompletedAt()).isNotNull();
        assertThat(pending.getReviewedBy()).isEqualTo(TEACHER_ID);
        assertThat(pending.getReviewedAt()).isNotNull();
        verify(trainingService).applyReviewProgress(eq(STUDENT_ID), eq(pending), any(LocalDate.class));
    }

    @Test
    void mark_alreadyMarkedWord_throwsConflict() {
        VocabularyAttempt pending = attempt(VocabularyAttemptStatus.PENDING_REVIEW, FIRST_ROW_ID);
        pending.getWords().get(0).setIsCorrect(true);
        when(attemptRepository.findById(ATTEMPT_ID)).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> reviewService.mark(TEACHER_ID, ATTEMPT_ID,
                new VocabularyReviewMarkRequest(FIRST_ROW_ID, false)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("уже проверено");
    }

    @Test
    void mark_notPendingAttempt_throwsConflict() {
        VocabularyAttempt completed = attempt(VocabularyAttemptStatus.COMPLETED, FIRST_ROW_ID);
        when(attemptRepository.findById(ATTEMPT_ID)).thenReturn(Optional.of(completed));

        assertThatThrownBy(() -> reviewService.mark(TEACHER_ID, ATTEMPT_ID,
                new VocabularyReviewMarkRequest(FIRST_ROW_ID, true)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("уже проверена");
    }

    @Test
    void mark_wordFromAnotherAttempt_throwsInvalidRequest() {
        VocabularyAttempt pending = attempt(VocabularyAttemptStatus.PENDING_REVIEW, FIRST_ROW_ID);
        when(attemptRepository.findById(ATTEMPT_ID)).thenReturn(Optional.of(pending));

        assertThatThrownBy(() -> reviewService.mark(TEACHER_ID, ATTEMPT_ID,
                new VocabularyReviewMarkRequest(999L, true)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Слова нет");
    }

    @Test
    void mark_foreignStudent_throwsAccessDenied() {
        VocabularyAttempt pending = attempt(VocabularyAttemptStatus.PENDING_REVIEW, FIRST_ROW_ID);
        when(attemptRepository.findById(ATTEMPT_ID)).thenReturn(Optional.of(pending));
        doThrow(new AccessDeniedException("не привязан"))
                .when(studentAccessService).assertTeacherOwnsStudent(TEACHER_ID, STUDENT_ID);

        assertThatThrownBy(() -> reviewService.mark(TEACHER_ID, ATTEMPT_ID,
                new VocabularyReviewMarkRequest(FIRST_ROW_ID, true)))
                .isInstanceOf(AccessDeniedException.class);
    }

    // ---------- helpers ----------

    private static User student() {
        return User.builder().id(STUDENT_ID).role(UserRole.STUDENT)
                .firstName("Karina").lastName("Ivanova").userName("karina").build();
    }

    private static Vocabulary pronunciationVocabulary(VocabularyWord... words) {
        Vocabulary vocabulary = Vocabulary.builder()
                .id(VOCABULARY_ID)
                .title("Pronunciation | 01.01.2027")
                .course(Course.builder().id(5L).name("A2+ — B1").build())
                .mode(VocabularyMode.PRONUNCIATION)
                .scope(VocabularyScope.INDIVIDUAL)
                .createdBy(User.builder().id(TEACHER_ID).role(UserRole.TEACHER).build())
                .build();
        vocabulary.getStudents().add(student());
        for (VocabularyWord word : words) {
            word.setVocabulary(vocabulary);
            vocabulary.getWords().add(word);
        }
        return vocabulary;
    }

    private static VocabularyAttempt attempt(VocabularyAttemptStatus status, Long... wordIds) {
        VocabularyAttempt attempt = VocabularyAttempt.builder()
                .id(ATTEMPT_ID)
                .studentId(STUDENT_ID)
                .vocabulary(pronunciationVocabulary())
                .kind(VocabularyAttemptKind.REVIEW)
                .status(status)
                .startedAt(Instant.parse("2027-01-01T11:10:00Z"))
                .totalWords(wordIds.length)
                .correctWords(0)
                .build();
        for (int i = 0; i < wordIds.length; i++) {
            VocabularyAttemptWord word = VocabularyAttemptWord.builder()
                    .id(wordIds[i])
                    .wordId(wordIds[i])
                    .sortOrder(i + 1)
                    .attempt(attempt)
                    .build();
            attempt.getWords().add(word);
        }
        return attempt;
    }

    private static Vocabulary pronunciationVocabulary() {
        Vocabulary vocabulary = Vocabulary.builder()
                .id(VOCABULARY_ID)
                .title("Pronunciation | 01.01.2027")
                .course(Course.builder().id(5L).name("A2+ — B1").build())
                .mode(VocabularyMode.PRONUNCIATION)
                .scope(VocabularyScope.INDIVIDUAL)
                .build();
        vocabulary.getWords().add(dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить"));
        vocabulary.getWords().add(dictionaryWord(SECOND_ROW_ID, "make up", "[meɪk ʌp]", "выдумывать"));
        return vocabulary;
    }

    private static VocabularyWord dictionaryWord(Long id, String word, String transcription, String translation) {
        return VocabularyWord.builder()
                .id(id)
                .sortOrder(id.intValue())
                .word(word)
                .transcription(transcription)
                .translation(translation)
                .build();
    }
}
