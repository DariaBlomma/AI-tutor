package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyAttemptKind;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.mappers.teacher.TeacherMapperImpl;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyWordCount;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyWordRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyWordRepository.VocabularyDueCount;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Словари ученика: назначенные словари с числом слов, streak (с разрывом — 0), наступившими словами и незаконченной попыткой. */
@ExtendWith(MockitoExtension.class)
class StudentVocabularyServiceTest {

    private static final Long STUDENT_ID = 20L;
    private static final Long COURSE_ID = 5L;
    private static final Long LESSON_ID = 1L;
    private static final List<Long> VOCABULARY_IDS = List.of(1L, 2L, 3L);

    @Mock
    private VocabularyRepository vocabularyRepository;
    @Mock
    private VocabularyWordRepository vocabularyWordRepository;
    @Mock
    private VocabularyAttemptRepository vocabularyAttemptRepository;
    @Mock
    private VocabularyStudentStatsRepository vocabularyStudentStatsRepository;

    private StudentVocabularyService studentVocabularyService;

    @BeforeEach
    void setUp() {
        studentVocabularyService = new StudentVocabularyService(vocabularyRepository, vocabularyWordRepository,
                vocabularyAttemptRepository, vocabularyStudentStatsRepository,
                new VocabularyMapper(new TeacherMapperImpl()));
    }

    @Test
    void list_returnsAssignedDictionariesWithCountsStreakAndActiveAttempt() {
        Vocabulary withLesson = vocabulary(1L, VocabularyScope.SHARED, "Unit 5 - Food & Drinks", lesson());
        Vocabulary individual = vocabulary(2L, VocabularyScope.INDIVIDUAL, "Произношение 11.12.26", null);
        Vocabulary abandoned = vocabulary(3L, VocabularyScope.SHARED, "Topic: Travel", null);
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of(withLesson, individual, abandoned));
        LocalDate today = LocalDate.now();
        when(vocabularyRepository.countWordsByVocabularyIds(VOCABULARY_IDS))
                .thenReturn(List.of(wordCount(1L, 45L)));
        when(vocabularyWordRepository.countDueForStudent(STUDENT_ID, VOCABULARY_IDS, today))
                .thenReturn(List.of(dueCount(2L, 7L)));
        when(vocabularyStudentStatsRepository.findByStudentIdAndVocabularyIdIn(STUDENT_ID, VOCABULARY_IDS))
                .thenReturn(List.of(stats(1L, 6, today), stats(3L, 4, today.minusDays(5))));
        when(vocabularyAttemptRepository.findByStudentIdAndVocabularyIdInAndStatusOrderByStartedAtDesc(
                STUDENT_ID, VOCABULARY_IDS, VocabularyAttemptStatus.IN_PROGRESS))
                .thenReturn(List.of(activeAttempt(900L, 2L)));

        List<StudentVocabularyListItemResponse> items = studentVocabularyService.list(STUDENT_ID, null, null, null);

        assertThat(items).extracting("id").containsExactly(1L, 2L, 3L);

        // Вчера занимался — streak 6; слов по сроку нет; попытки нет.
        StudentVocabularyListItemResponse first = items.get(0);
        assertThat(first.getTitle()).isEqualTo("Unit 5 - Food & Drinks");
        assertThat(first.getScope()).isEqualTo(VocabularyScope.SHARED);
        assertThat(first.getCourseId()).isEqualTo(COURSE_ID);
        assertThat(first.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(first.getLessonId()).isEqualTo(LESSON_ID);
        assertThat(first.getLessonTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(first.getWordCount()).isEqualTo(45L);
        assertThat(first.getStreak()).isEqualTo(6);
        assertThat(first.getDueWordsCount()).isZero();
        assertThat(first.getActiveAttemptId()).isNull();

        // Незаконченная попытка — продолжаем её; 7 слов по сроку; строки статистики нет — 0.
        StudentVocabularyListItemResponse second = items.get(1);
        assertThat(second.getScope()).isEqualTo(VocabularyScope.INDIVIDUAL);
        assertThat(second.getLessonId()).isNull();
        assertThat(second.getLessonTitle()).isNull();
        assertThat(second.getWordCount()).isZero();
        assertThat(second.getStreak()).isZero();
        assertThat(second.getDueWordsCount()).isEqualTo(7L);
        assertThat(second.getActiveAttemptId()).isEqualTo(900L);

        // Streak с разрывом (последняя тренировка 5 дней назад) показывается как 0.
        StudentVocabularyListItemResponse third = items.get(2);
        assertThat(third.getStreak()).isZero();
        assertThat(third.getActiveAttemptId()).isNull();
    }

    @Test
    void list_newestLast() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of());

        studentVocabularyService.list(STUDENT_ID, COURSE_ID, null, null);

        verify(vocabularyRepository).findAll(ArgumentMatchers.<Specification<Vocabulary>>any(),
                ArgumentMatchers.same(VocabularySpecifications.LIST_ORDER));
    }

    @Test
    void list_emptyResult_skipsAggregateQueries() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of());

        List<StudentVocabularyListItemResponse> items = studentVocabularyService.list(STUDENT_ID, null, null, null);

        assertThat(items).isEmpty();
        verify(vocabularyRepository, never()).countWordsByVocabularyIds(anyList());
        verifyNoInteractions(vocabularyWordRepository, vocabularyAttemptRepository, vocabularyStudentStatsRepository);
    }

    @Test
    void currentStreak_countsOnlyUnbrokenChain() {
        LocalDate today = LocalDate.now();

        assertThat(StudentVocabularyService.currentStreak(null, today)).isZero();
        assertThat(StudentVocabularyService.currentStreak(stats(1L, 6, today), today)).isEqualTo(6);
        assertThat(StudentVocabularyService.currentStreak(stats(1L, 6, today.minusDays(1)), today)).isEqualTo(6);
        assertThat(StudentVocabularyService.currentStreak(stats(1L, 6, today.minusDays(2)), today)).isZero();
    }

    // ---------- helpers ----------

    private static Lesson lesson() {
        return Lesson.builder()
                .id(LESSON_ID)
                .title("Lesson 1. All Tenses")
                .course(Course.builder().id(COURSE_ID).name("A2+ — B1")
                        .teacher(User.builder().id(10L).role(UserRole.TEACHER).build()).build())
                .build();
    }

    private static Vocabulary vocabulary(Long id, VocabularyScope scope, String title, Lesson vocabLesson) {
        return Vocabulary.builder()
                .id(id)
                .course(Course.builder().id(COURSE_ID).name("A2+ — B1").build())
                .lesson(vocabLesson)
                .mode(VocabularyMode.NEW_WORDS)
                .scope(scope)
                .title(title)
                .createdBy(User.builder().id(10L).role(UserRole.TEACHER).build())
                .build();
    }

    private static VocabularyStudentStats stats(Long vocabularyId, int streak, LocalDate lastReviewDate) {
        return VocabularyStudentStats.builder()
                .studentId(STUDENT_ID)
                .vocabularyId(vocabularyId)
                .streak(streak)
                .longestStreak(9)
                .lastReviewDate(lastReviewDate)
                .build();
    }

    private static VocabularyAttempt activeAttempt(Long id, Long vocabularyId) {
        return VocabularyAttempt.builder()
                .id(id)
                .studentId(STUDENT_ID)
                .vocabulary(Vocabulary.builder().id(vocabularyId).build())
                .kind(VocabularyAttemptKind.REVIEW)
                .status(VocabularyAttemptStatus.IN_PROGRESS)
                .startedAt(Instant.now())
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

    private static VocabularyDueCount dueCount(Long vocabularyId, long count) {
        return new VocabularyDueCount() {
            @Override
            public Long getVocabularyId() {
                return vocabularyId;
            }

            @Override
            public long getDueCount() {
                return count;
            }
        };
    }
}
