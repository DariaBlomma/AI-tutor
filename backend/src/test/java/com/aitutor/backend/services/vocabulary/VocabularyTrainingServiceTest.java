package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyAnswerRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyAnswerResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptReportResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptSessionResponse;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyAttemptWord;
import com.aitutor.backend.entities.VocabularyProgress;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyAttemptKind;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyProgressRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyWordRepository;
import com.aitutor.backend.services.audio.AudioFileService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Прохождение словаря: старт и продолжение попытки (слова по сроку, этап знакомства мэтчингом у
 * «Новых слов»), ответы по словам с сохранением, завершение с коробками Leitner и streak,
 * записи «Произношения» (на проверку учителю) и детальный отчёт.
 */
@ExtendWith(MockitoExtension.class)
class VocabularyTrainingServiceTest {

    private static final Long STUDENT_ID = 20L;
    private static final Long VOCABULARY_ID = 100L;
    private static final Long ATTEMPT_ID = 500L;
    /** id строки словаря = id строки ответа попытки (в тестах совпадают). */
    private static final Long FIRST_ROW_ID = 1L;
    private static final Long SECOND_ROW_ID = 2L;

    @Mock
    private VocabularyRepository vocabularyRepository;
    @Mock
    private VocabularyWordRepository vocabularyWordRepository;
    @Mock
    private VocabularyProgressRepository vocabularyProgressRepository;
    @Mock
    private VocabularyAttemptRepository vocabularyAttemptRepository;
    @Mock
    private VocabularyStudentStatsRepository vocabularyStudentStatsRepository;
    @Mock
    private AudioFileService audioFileService;
    @Captor
    private ArgumentCaptor<Iterable<VocabularyProgress>> progressCaptor;
    @Captor
    private ArgumentCaptor<VocabularyStudentStats> statsCaptor;

    private VocabularyTrainingService vocabularyTrainingService;
    private Vocabulary newWordsVocabulary;
    private Vocabulary pronunciationVocabulary;

    @BeforeEach
    void setUp() {
        vocabularyTrainingService = new VocabularyTrainingService(vocabularyRepository, vocabularyWordRepository,
                vocabularyProgressRepository, vocabularyAttemptRepository, vocabularyStudentStatsRepository,
                audioFileService);
        // Тексты вопросов и отчётов теперь из словаря — попытки в тестах ссылаются на его строки.
        newWordsVocabulary = vocabulary(VocabularyMode.NEW_WORDS,
                dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить"),
                dictionaryWord(SECOND_ROW_ID, "make up", "[meɪk ʌp]", "выдумывать"));
        pronunciationVocabulary = vocabulary(VocabularyMode.PRONUNCIATION,
                dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить"),
                dictionaryWord(SECOND_ROW_ID, "make up", "[meɪk ʌp]", "выдумывать"));
    }

    // ---------- старт и продолжение ----------

    @Test
    void startOrResume_returnsUnfinishedAttemptWithSavedAnswers() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID), attemptWord(SECOND_ROW_ID));
        active.getWords().get(0).setStudentAnswer("Believe");
        active.getWords().get(0).setIsCorrect(true);
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(newWordsVocabulary));
        stubActiveAttempt(active);

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        assertThat(session.getId()).isEqualTo(ATTEMPT_ID);
        assertThat(session.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
        assertThat(session.getMode()).isEqualTo(VocabularyMode.NEW_WORDS);
        assertThat(session.getVocabularyId()).isEqualTo(VOCABULARY_ID);
        assertThat(session.getTitle()).isEqualTo("Unit 5 - Food & Drinks");
        assertThat(session.getWords()).hasSize(2);
        assertThat(session.getWords().get(0).getId()).isEqualTo(FIRST_ROW_ID);
        assertThat(session.getWords().get(0).getPrompt()).isEqualTo("верить");
        assertThat(session.getWords().get(0).getAnswer()).isEqualTo("Believe");
        // Верность пройденных слов возвращается с попыткой — полоса цифр красит её и после возобновления.
        assertThat(session.getWords().get(0).getIsCorrect()).isTrue();
        assertThat(session.getWords().get(1).getIsCorrect()).isNull();
        assertThat(session.getWords().get(1).getAnswer()).isNull();
        assertThat(session.getWords().get(1).getAudioUrl()).isNull();
        verify(vocabularyWordRepository, never()).findDueForStudent(anyLong(), anyLong(), any(), anyBoolean(), any());
        verify(vocabularyAttemptRepository, never()).save(any(VocabularyAttempt.class));
    }

    @Test
    void startOrResume_createsAttemptOfDueWordsWithoutEnglishWord() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(newWordsVocabulary));
        stubNoActiveAttempt();
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(true), any()))
                .thenReturn(List.of(dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить"),
                        dictionaryWord(SECOND_ROW_ID, "make up", "[meɪk ʌp]", "выдумывать")));
        when(vocabularyAttemptRepository.save(any(VocabularyAttempt.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        // Ученику — только перевод: английское слово и транскрипция в попытку не отдаются.
        assertThat(session.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
        // Словарь короче 8 слов — этап знакомства не показать (не из чего собрать варианты).
        assertThat(session.getShowMatching()).isFalse();
        assertThat(session.getWords()).hasSize(2);
        assertThat(session.getWords().get(0).getPrompt()).isEqualTo("верить");
        assertThat(session.getWords().get(0).getTranscription()).isNull();
        assertThat(session.getWords().get(0).getWord()).isNull();
        assertThat(session.getWords().get(0).getIsCorrect()).isNull();
        assertThat(session.getWords().get(0).getAnswer()).isNull();
        assertThat(session.getWords().get(1).getSortOrder()).isEqualTo(2);

        ArgumentCaptor<VocabularyAttempt> captor = ArgumentCaptor.forClass(VocabularyAttempt.class);
        verify(vocabularyAttemptRepository).save(captor.capture());
        VocabularyAttempt saved = captor.getValue();
        assertThat(saved.getStudentId()).isEqualTo(STUDENT_ID);
        assertThat(saved.getKind()).isEqualTo(VocabularyAttemptKind.REVIEW);
        assertThat(saved.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
        assertThat(saved.getStartedAt()).isNotNull();
        assertThat(saved.getTotalWords()).isEqualTo(2);
        // Ссылки ответов на строки словаря в порядке словаря; текст — из словаря при выводе.
        assertThat(saved.getWords()).extracting(VocabularyAttemptWord::getWordId)
                .containsExactly(FIRST_ROW_ID, SECOND_ROW_ID);
        assertThat(saved.getWords().get(0).getSortOrder()).isEqualTo(1);
        assertThat(saved.getWords().get(0).getStudentAnswer()).isNull();
    }

    @Test
    void startOrResume_pronunciation_promptsWithWordAndTranscription() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(pronunciationVocabulary));
        stubNoActiveAttempt();
        // Перевод для произношения не обязателен: достаточно самого слова.
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(false), any()))
                .thenReturn(List.of(dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить")));
        when(vocabularyAttemptRepository.save(any(VocabularyAttempt.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        assertThat(session.getMode()).isEqualTo(VocabularyMode.PRONUNCIATION);
        assertThat(session.getShowMatching()).isFalse();
        assertThat(session.getWords().get(0).getPrompt()).isEqualTo("believe");
        assertThat(session.getWords().get(0).getTranscription()).isEqualTo("[bɪˈliːv]");
    }

    @Test
    void startOrResume_newWordsFirstRound_showsMatchingWithEnglishWords() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(eightWordVocabulary(VocabularyMode.NEW_WORDS)));
        stubNoActiveAttempt();
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(true), any()))
                .thenReturn(List.of(dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить"),
                        dictionaryWord(SECOND_ROW_ID, "make up", "[meɪk ʌp]", "выдумывать")));
        when(vocabularyAttemptRepository.save(any(VocabularyAttempt.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        // Этап знакомства: английские слова отдаются попытке — из них собираются варианты мэтчинга
        // (тексты — из строк словаря, не из заглушек due). Пул вариантов — весь словарь.
        assertThat(session.getShowMatching()).isTrue();
        assertThat(session.getWords().get(0).getPrompt()).isEqualTo("слово1");
        assertThat(session.getWords().get(0).getWord()).isEqualTo("word1");
        assertThat(session.getWords().get(1).getWord()).isEqualTo("word2");
        assertThat(session.getWords().get(0).getTranscription()).isNull();
        assertThat(session.getMatchingWords()).hasSize(VocabularyTrainingService.MATCHING_MIN_DICTIONARY_WORDS);
        assertThat(session.getMatchingWords().get(0).getId()).isEqualTo(1L);
        assertThat(session.getMatchingWords().get(0).getWord()).isEqualTo("word1");
    }

    @Test
    void startOrResume_reviewOfLearnedWords_hidesMatching() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(eightWordVocabulary(VocabularyMode.NEW_WORDS)));
        stubNoActiveAttempt();
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(true), any()))
                .thenReturn(List.of(dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить")));
        when(vocabularyAttemptRepository.save(any(VocabularyAttempt.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        // Слова прохода уже учились — повторение сразу вписывается (мэтчинг подсказал бы ответы).
        when(vocabularyProgressRepository.findByStudentIdAndWordIdIn(anyLong(), any()))
                .thenReturn(List.of(VocabularyProgress.builder()
                        .studentId(STUDENT_ID).wordId(FIRST_ROW_ID).box(2).correctCount(1).wrongCount(0).build()));

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        assertThat(session.getShowMatching()).isFalse();
        assertThat(session.getWords().get(0).getWord()).isNull();
    }

    @Test
    void startOrResume_resumedWithSavedAnswer_hidesMatching() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID))
                .thenReturn(Optional.of(eightWordVocabulary(VocabularyMode.NEW_WORDS)));
        // Ушёл во время вписывания — продолжение сразу с ввода, без повторного мэтчинга.
        Vocabulary vocabulary = eightWordVocabulary(VocabularyMode.NEW_WORDS);
        VocabularyAttempt active = attempt(vocabulary,
                VocabularyAttemptStatus.IN_PROGRESS, attemptWord(FIRST_ROW_ID), attemptWord(SECOND_ROW_ID));
        active.getWords().get(0).setStudentAnswer("Believe");
        active.getWords().get(0).setIsCorrect(true);
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(vocabulary));
        stubActiveAttempt(active);

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        assertThat(session.getShowMatching()).isFalse();
        assertThat(session.getWords().get(0).getWord()).isNull();
        verify(vocabularyProgressRepository, never()).findByStudentIdAndWordIdIn(anyLong(), any());
    }

    @Test
    void startOrResume_noDueWords_returnsLastAttempt() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(newWordsVocabulary));
        stubNoActiveAttempt();
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(true), any()))
                .thenReturn(List.of());
        VocabularyAttempt last = attempt(newWordsVocabulary, VocabularyAttemptStatus.COMPLETED,
                attemptWord(FIRST_ROW_ID));
        when(vocabularyAttemptRepository.findFirstByStudentIdAndVocabularyIdOrderByStartedAtDesc(
                STUDENT_ID, VOCABULARY_ID)).thenReturn(Optional.of(last));

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        assertThat(session.getId()).isEqualTo(last.getId());
        assertThat(session.getStatus()).isEqualTo(VocabularyAttemptStatus.COMPLETED);
        verify(vocabularyAttemptRepository, never()).save(any(VocabularyAttempt.class));
    }

    @Test
    void startOrResume_noDueWordsAndNoAttempts_throwsNothingDue() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(newWordsVocabulary));
        stubNoActiveAttempt();
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(true), any()))
                .thenReturn(List.of());
        when(vocabularyAttemptRepository.findFirstByStudentIdAndVocabularyIdOrderByStartedAtDesc(
                STUDENT_ID, VOCABULARY_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage(VocabularyTrainingService.NOTHING_DUE_MESSAGE);
        verify(vocabularyAttemptRepository, never()).save(any(VocabularyAttempt.class));
    }

    @Test
    void startOrResume_parallelStart_returnsAttemptStartedFirst() {
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(newWordsVocabulary));
        VocabularyAttempt first = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        // Гонка двух одновременных POST (StrictMode, две вкладки): первая проверка — попытки нет,
        // под advisory-локом — уже есть (создана параллельным запросом); вторую не создаём.
        when(vocabularyAttemptRepository.findFirstByStudentIdAndVocabularyIdAndStatusOrderByStartedAtDesc(
                STUDENT_ID, VOCABULARY_ID, VocabularyAttemptStatus.IN_PROGRESS))
                .thenReturn(Optional.empty(), Optional.of(first));
        when(vocabularyWordRepository.findDueForStudent(eq(STUDENT_ID), eq(VOCABULARY_ID), any(), eq(true), any()))
                .thenReturn(List.of(dictionaryWord(FIRST_ROW_ID, "believe", "[bɪˈliːv]", "верить")));

        VocabularyAttemptSessionResponse session = vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID);

        assertThat(session.getId()).isEqualTo(ATTEMPT_ID);
        assertThat(session.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
        verify(vocabularyAttemptRepository).lockAttemptCreation(VOCABULARY_ID, STUDENT_ID);
        verify(vocabularyAttemptRepository, never()).save(any(VocabularyAttempt.class));
    }

    @Test
    void startOrResume_dictionaryNotAssigned_throwsNotFound() {
        Vocabulary foreign = Vocabulary.builder()
                .id(VOCABULARY_ID).mode(VocabularyMode.NEW_WORDS).scope(VocabularyScope.SHARED).title("Чужой")
                .course(course()).build();
        when(vocabularyRepository.findByIdAndDeletedAtIsNull(VOCABULARY_ID)).thenReturn(Optional.of(foreign));

        assertThatThrownBy(() -> vocabularyTrainingService.startOrResume(STUDENT_ID, VOCABULARY_ID))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(vocabularyAttemptRepository);
    }

    // ---------- печатный ответ ----------

    @Test
    void submitAnswer_savesAnswerWithoutFinishing() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID), attemptWord(SECOND_ROW_ID));
        stubOwned(active);

        VocabularyAnswerResponse response = vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "  Believe  "));

        assertThat(response.getAttemptId()).isEqualTo(ATTEMPT_ID);
        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
        assertThat(response.getIsCorrect()).isTrue();
        assertThat(active.getWords().get(0).getStudentAnswer()).isEqualTo("Believe");
        assertThat(active.getWords().get(0).getIsCorrect()).isTrue();
        assertThat(active.getCompletedAt()).isNull();
        verifyNoInteractions(vocabularyProgressRepository, vocabularyStudentStatsRepository);
    }

    @Test
    void submitAnswer_ignoresCaseAndExtraSpaces() {
        Vocabulary custom = vocabulary(VocabularyMode.NEW_WORDS,
                dictionaryWord(FIRST_ROW_ID, "to be fond of", "[t]", "питать слабость к"));
        VocabularyAttempt active = attempt(custom, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);
        stubExistingProgress();

        vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "  To   be FOND of "));

        assertThat(active.getWords().get(0).getStudentAnswer()).isEqualTo("To   be FOND of");
        assertThat(active.getWords().get(0).getIsCorrect()).isTrue();
    }

    @Test
    void submitAnswer_wrongAnswer_returnsCorrectWord() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID), attemptWord(SECOND_ROW_ID));
        stubOwned(active);

        VocabularyAnswerResponse response = vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "belive"));

        assertThat(response.getIsCorrect()).isFalse();
        assertThat(response.getCorrectWord()).isEqualTo("believe");
        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
    }

    @Test
    void submitAnswer_lastAnswer_completesAndMovesBoxes() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID), attemptWord(SECOND_ROW_ID));
        active.getWords().get(1).setStudentAnswer("makeup");
        active.getWords().get(1).setIsCorrect(false);
        stubOwned(active);
        stubExistingProgress();

        VocabularyAnswerResponse response = vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe"));

        LocalDate today = LocalDate.now();
        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.COMPLETED);
        assertThat(response.getIsCorrect()).isTrue();
        assertThat(active.getCompletedAt()).isNotNull();
        assertThat(active.getCorrectWords()).isEqualTo(1);

        // Верное слово из Box 3 → Box 4 (через 14 дней); неверное новое → Box 1 (завтра).
        verify(vocabularyProgressRepository).saveAll(progressCaptor.capture());
        List<VocabularyProgress> saved = toList(progressCaptor.getValue());
        assertThat(saved).hasSize(2);
        VocabularyProgress believed = saved.stream().filter(p -> p.getWordId().equals(FIRST_ROW_ID)).findFirst().orElseThrow();
        assertThat(believed.getBox()).isEqualTo(4);
        assertThat(believed.getNextReviewDate()).isEqualTo(today.plusDays(VocabularyTrainingService.REVIEW_INTERVAL_DAYS[3]));
        assertThat(believed.getCorrectCount()).isEqualTo(6);
        assertThat(believed.getWrongCount()).isEqualTo(1);
        assertThat(believed.getLastAnsweredAt()).isNotNull();
        VocabularyProgress madeUp = saved.stream().filter(p -> p.getWordId().equals(SECOND_ROW_ID)).findFirst().orElseThrow();
        assertThat(madeUp.getBox()).isEqualTo(1);
        assertThat(madeUp.getNextReviewDate()).isEqualTo(today.plusDays(1));
        assertThat(madeUp.getCorrectCount()).isZero();
        assertThat(madeUp.getWrongCount()).isEqualTo(1);

        // Первая тренировка по сроку — streak 1.
        verify(vocabularyStudentStatsRepository).save(statsCaptor.capture());
        assertThat(statsCaptor.getValue().getStreak()).isEqualTo(1);
        assertThat(statsCaptor.getValue().getLongestStreak()).isEqualTo(1);
        assertThat(statsCaptor.getValue().getLastReviewDate()).isEqualTo(today);
    }

    @Test
    void submitAnswer_streakContinuesFromYesterday() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);
        when(vocabularyProgressRepository.findByStudentIdAndWordIdIn(anyLong(), any())).thenReturn(List.of());
        LocalDate today = LocalDate.now();
        when(vocabularyStudentStatsRepository.findByStudentIdAndVocabularyId(STUDENT_ID, VOCABULARY_ID))
                .thenReturn(Optional.of(stats(6, 9, today.minusDays(1))));

        vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe"));

        verify(vocabularyStudentStatsRepository).save(statsCaptor.capture());
        assertThat(statsCaptor.getValue().getStreak()).isEqualTo(7);
        assertThat(statsCaptor.getValue().getLongestStreak()).isEqualTo(9);
        assertThat(statsCaptor.getValue().getLastReviewDate()).isEqualTo(today);
    }

    @Test
    void submitAnswer_streakDoesNotGrowSameDay() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);
        when(vocabularyProgressRepository.findByStudentIdAndWordIdIn(anyLong(), any())).thenReturn(List.of());
        when(vocabularyStudentStatsRepository.findByStudentIdAndVocabularyId(STUDENT_ID, VOCABULARY_ID))
                .thenReturn(Optional.of(stats(6, 9, LocalDate.now())));

        vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe"));

        verify(vocabularyStudentStatsRepository).save(statsCaptor.capture());
        assertThat(statsCaptor.getValue().getStreak()).isEqualTo(6);
    }

    @Test
    void submitAnswer_pronunciationDictionary_throwsInvalidRequest() {
        VocabularyAttempt active = attempt(pronunciationVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);

        assertThatThrownBy(() -> vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe")))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("аудио");
    }

    @Test
    void submitAnswer_alreadyAnswered_throwsConflict() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        active.getWords().get(0).setStudentAnswer("believe");
        stubOwned(active);

        assertThatThrownBy(() -> vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe")))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("уже есть ответ");
    }

    @Test
    void submitAnswer_attemptNotInProgress_throwsConflict() {
        VocabularyAttempt completed = attempt(newWordsVocabulary, VocabularyAttemptStatus.COMPLETED,
                attemptWord(FIRST_ROW_ID));
        stubOwned(completed);

        assertThatThrownBy(() -> vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe")))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void submitAnswer_blankAnswer_throwsInvalidRequest() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);

        assertThatThrownBy(() -> vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "   ")))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Введите слово");
        assertThat(active.getWords().get(0).getStudentAnswer()).isNull();
    }

    @Test
    void submitAnswer_foreignAttempt_throwsNotFound() {
        when(vocabularyAttemptRepository.findByIdAndStudentId(ATTEMPT_ID, STUDENT_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> vocabularyTrainingService.submitAnswer(STUDENT_ID, ATTEMPT_ID,
                new VocabularyAnswerRequest(FIRST_ROW_ID, "believe")))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ---------- запись ----------

    @Test
    void uploadRecording_storesRecordingAndSetsPendingReviewAfterLastWord() {
        VocabularyAttempt active = attempt(pronunciationVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);
        MultipartFile file = new MockMultipartFile("file", "word.webm", "audio/webm", new byte[] {1, 2, 3});
        AudioFile stored = audioFile();
        when(audioFileService.storeVocabularyAttemptRecording(file, FIRST_ROW_ID, 3, STUDENT_ID)).thenReturn(stored);

        VocabularyAnswerResponse response = vocabularyTrainingService.uploadRecording(STUDENT_ID, ATTEMPT_ID,
                FIRST_ROW_ID, file, 3);

        // Последняя запись завершает попытку и отправляет её учителю; правильность неизвестна.
        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.PENDING_REVIEW);
        assertThat(response.getIsCorrect()).isNull();
        assertThat(active.getCompletedAt()).isNotNull();
        assertThat(active.getWords().get(0).getAudioFile()).isSameAs(stored);
        assertThat(active.getWords().get(0).getIsCorrect()).isNull();
        verifyNoInteractions(vocabularyProgressRepository, vocabularyStudentStatsRepository);
    }

    @Test
    void uploadRecording_notLastWord_attemptStaysInProgress() {
        VocabularyAttempt active = attempt(pronunciationVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID), attemptWord(SECOND_ROW_ID));
        stubOwned(active);
        MultipartFile file = new MockMultipartFile("file", "word.webm", "audio/webm", new byte[] {1});
        // Нулевая длительность не сохраняется — null.
        when(audioFileService.storeVocabularyAttemptRecording(file, FIRST_ROW_ID, null, STUDENT_ID))
                .thenReturn(audioFile());

        VocabularyAnswerResponse response = vocabularyTrainingService.uploadRecording(STUDENT_ID, ATTEMPT_ID,
                FIRST_ROW_ID, file, 0);

        assertThat(response.getStatus()).isEqualTo(VocabularyAttemptStatus.IN_PROGRESS);
        assertThat(active.getCompletedAt()).isNull();
        verifyNoInteractions(vocabularyProgressRepository);
    }

    @Test
    void uploadRecording_newWordsDictionary_throwsInvalidRequest() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);
        MultipartFile file = new MockMultipartFile("file", "word.webm", "audio/webm", new byte[] {1});

        assertThatThrownBy(() -> vocabularyTrainingService.uploadRecording(STUDENT_ID, ATTEMPT_ID,
                FIRST_ROW_ID, file, 3))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("текстом");
        verifyNoInteractions(audioFileService);
    }

    // ---------- отчёт ----------

    @Test
    void getReport_mapsWordsAndTotals() {
        Instant started = Instant.parse("2026-12-27T11:10:00Z");
        // Отдельный словарь: тексты строк отчёта читаются из него (снимков больше нет).
        Vocabulary custom = vocabulary(VocabularyMode.NEW_WORDS,
                dictionaryWord(FIRST_ROW_ID, "make a decision", "[m]", "принять решение"),
                dictionaryWord(SECOND_ROW_ID, "delicious", "[d]", "вкусный"));
        VocabularyAttempt finished = attempt(custom, VocabularyAttemptStatus.COMPLETED,
                attemptWord(FIRST_ROW_ID),
                attemptWord(SECOND_ROW_ID));
        finished.setStartedAt(started);
        finished.setCompletedAt(started.plus(Duration.ofSeconds(260)));
        finished.setCorrectWords(1);
        finished.getWords().get(0).setStudentAnswer("make a decission");
        finished.getWords().get(0).setIsCorrect(false);
        finished.getWords().get(1).setStudentAnswer("delicious");
        finished.getWords().get(1).setIsCorrect(true);
        stubOwned(finished);

        VocabularyAttemptReportResponse report = vocabularyTrainingService.getReport(STUDENT_ID, ATTEMPT_ID);

        assertThat(report.getId()).isEqualTo(ATTEMPT_ID);
        assertThat(report.getStatus()).isEqualTo(VocabularyAttemptStatus.COMPLETED);
        assertThat(report.getMode()).isEqualTo(VocabularyMode.NEW_WORDS);
        assertThat(report.getStartedAt()).isEqualTo(started);
        assertThat(report.getDurationSeconds()).isEqualTo(260L);
        assertThat(report.getTotalWords()).isEqualTo(2);
        assertThat(report.getCorrectWords()).isEqualTo(1);
        assertThat(report.getAccuracyPercent()).isEqualTo(50);
        assertThat(report.getVocabularyId()).isEqualTo(VOCABULARY_ID);
        assertThat(report.getVocabularyTitle()).isEqualTo("Unit 5 - Food & Drinks");
        assertThat(report.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(report.getLessonTitle()).isNull();
        assertThat(report.getWords()).hasSize(2);
        assertThat(report.getWords().get(0).getSortOrder()).isEqualTo(1);
        assertThat(report.getWords().get(0).getWord()).isEqualTo("make a decision");
        assertThat(report.getWords().get(0).getTranslation()).isEqualTo("принять решение");
        assertThat(report.getWords().get(0).getStudentAnswer()).isEqualTo("make a decission");
        assertThat(report.getWords().get(0).getIsCorrect()).isFalse();
        assertThat(report.getWords().get(1).getIsCorrect()).isTrue();
    }

    @Test
    void getReport_pendingReview_hasNoTotalsAndLinksRecording() {
        VocabularyAttempt pending = attempt(pronunciationVocabulary, VocabularyAttemptStatus.PENDING_REVIEW,
                attemptWord(FIRST_ROW_ID));
        pending.setCompletedAt(Instant.now());
        AudioFile stored = audioFile();
        pending.getWords().get(0).setAudioFile(stored);
        stubOwned(pending);

        VocabularyAttemptReportResponse report = vocabularyTrainingService.getReport(STUDENT_ID, ATTEMPT_ID);

        assertThat(report.getStatus()).isEqualTo(VocabularyAttemptStatus.PENDING_REVIEW);
        assertThat(report.getCorrectWords()).isNull();
        assertThat(report.getAccuracyPercent()).isNull();
        assertThat(report.getWords().get(0).getIsCorrect()).isNull();
        assertThat(report.getWords().get(0).getAudioUrl()).isEqualTo("/audio/files/" + stored.getPublicId());
    }

    @Test
    void getReport_inProgress_hasNoTotals() {
        VocabularyAttempt active = attempt(newWordsVocabulary, VocabularyAttemptStatus.IN_PROGRESS,
                attemptWord(FIRST_ROW_ID));
        stubOwned(active);

        VocabularyAttemptReportResponse report = vocabularyTrainingService.getReport(STUDENT_ID, ATTEMPT_ID);

        assertThat(report.getCompletedAt()).isNull();
        assertThat(report.getDurationSeconds()).isNull();
        assertThat(report.getCorrectWords()).isNull();
    }

    @Test
    void accuracyPercent_roundsToWhole() {
        assertThat(VocabularyTrainingService.accuracyPercent(10, 12)).isEqualTo(83);
        assertThat(VocabularyTrainingService.accuracyPercent(2, 3)).isEqualTo(67);
        assertThat(VocabularyTrainingService.accuracyPercent(0, 0)).isZero();
    }

    // ---------- helpers ----------

    private void stubActiveAttempt(VocabularyAttempt active) {
        when(vocabularyAttemptRepository.findFirstByStudentIdAndVocabularyIdAndStatusOrderByStartedAtDesc(
                STUDENT_ID, VOCABULARY_ID, VocabularyAttemptStatus.IN_PROGRESS)).thenReturn(Optional.of(active));
    }

    private void stubNoActiveAttempt() {
        when(vocabularyAttemptRepository.findFirstByStudentIdAndVocabularyIdAndStatusOrderByStartedAtDesc(
                STUDENT_ID, VOCABULARY_ID, VocabularyAttemptStatus.IN_PROGRESS)).thenReturn(Optional.empty());
    }

    private void stubOwned(VocabularyAttempt attempt) {
        when(vocabularyAttemptRepository.findByIdAndStudentId(ATTEMPT_ID, STUDENT_ID)).thenReturn(Optional.of(attempt));
    }

    /** Первое слово уже в Box 3, строки статистики нет (первая тренировка по сроку). */
    private void stubExistingProgress() {
        when(vocabularyProgressRepository.findByStudentIdAndWordIdIn(anyLong(), any())).thenReturn(List.of(
                VocabularyProgress.builder().studentId(STUDENT_ID).wordId(FIRST_ROW_ID).box(3)
                        .correctCount(5).wrongCount(1).build()));
        when(vocabularyStudentStatsRepository.findByStudentIdAndVocabularyId(anyLong(), anyLong()))
                .thenReturn(Optional.empty());
    }

    /** Словарь с восемью строками — минимум, при котором показывается этап знакомства. */
    private static Vocabulary eightWordVocabulary(VocabularyMode mode) {
        VocabularyWord[] words = new VocabularyWord[VocabularyTrainingService.MATCHING_MIN_DICTIONARY_WORDS];
        for (int i = 0; i < words.length; i++) {
            words[i] = dictionaryWord((long) (i + 1), "word" + (i + 1), "[w" + (i + 1) + "]", "слово" + (i + 1));
        }
        return vocabulary(mode, words);
    }

    private static Vocabulary vocabulary(VocabularyMode mode, VocabularyWord... words) {
        Vocabulary vocabulary = Vocabulary.builder()
                .id(VOCABULARY_ID)
                .title("Unit 5 - Food & Drinks")
                .course(course())
                .mode(mode)
                .scope(VocabularyScope.SHARED)
                .createdBy(User.builder().id(10L).role(UserRole.TEACHER).build())
                .build();
        vocabulary.getStudents().add(User.builder().id(STUDENT_ID).role(UserRole.STUDENT).build());
        for (VocabularyWord word : words) {
            word.setVocabulary(vocabulary);
            vocabulary.getWords().add(word);
        }
        return vocabulary;
    }

    private static Course course() {
        return Course.builder().id(5L).name("A2+ — B1")
                .teacher(User.builder().id(10L).role(UserRole.TEACHER).build()).build();
    }

    private static VocabularyAttempt attempt(Vocabulary vocabulary, VocabularyAttemptStatus status,
                                             VocabularyAttemptWord... words) {
        VocabularyAttempt attempt = VocabularyAttempt.builder()
                .id(ATTEMPT_ID)
                .studentId(STUDENT_ID)
                .vocabulary(vocabulary)
                .kind(VocabularyAttemptKind.REVIEW)
                .status(status)
                .startedAt(Instant.parse("2026-12-27T11:10:00Z"))
                .totalWords(words.length)
                .correctWords(0)
                .build();
        for (VocabularyAttemptWord word : words) {
            word.setAttempt(attempt);
            attempt.getWords().add(word);
        }
        return attempt;
    }

    /** Строка ответа попытки: только ссылка на строку словаря — текст берётся из словаря. */
    private static VocabularyAttemptWord attemptWord(Long wordId) {
        return VocabularyAttemptWord.builder()
                .id(wordId)
                .wordId(wordId)
                .sortOrder(wordId.intValue())
                .build();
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

    private static VocabularyStudentStats stats(int streak, int longestStreak, LocalDate lastReviewDate) {
        return VocabularyStudentStats.builder()
                .studentId(STUDENT_ID).vocabularyId(VOCABULARY_ID)
                .streak(streak).longestStreak(longestStreak).lastReviewDate(lastReviewDate)
                .build();
    }

    private static AudioFile audioFile() {
        return AudioFile.builder().publicId(UUID.randomUUID()).build();
    }

    private static List<VocabularyProgress> toList(Iterable<VocabularyProgress> iterable) {
        List<VocabularyProgress> list = new ArrayList<>();
        iterable.forEach(list::add);
        return list;
    }
}
