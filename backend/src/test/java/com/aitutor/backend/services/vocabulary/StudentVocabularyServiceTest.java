package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.mappers.teacher.TeacherMapperImpl;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyWordCount;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Словари ученика: назначенные словари с числом слов и streak (нет строки статистики — 0), порядок и пустой список. */
@ExtendWith(MockitoExtension.class)
class StudentVocabularyServiceTest {

    private static final Long STUDENT_ID = 20L;
    private static final Long COURSE_ID = 5L;
    private static final Long LESSON_ID = 1L;

    @Mock
    private VocabularyRepository vocabularyRepository;
    @Mock
    private VocabularyStudentStatsRepository vocabularyStudentStatsRepository;

    private StudentVocabularyService studentVocabularyService;

    @BeforeEach
    void setUp() {
        studentVocabularyService = new StudentVocabularyService(vocabularyRepository,
                vocabularyStudentStatsRepository, new VocabularyMapper(new TeacherMapperImpl()));
    }

    @Test
    void list_returnsAssignedDictionariesWithWordCountsAndStreaks() {
        Vocabulary withLesson = vocabulary(1L, VocabularyScope.SHARED, "Unit 5 - Food & Drinks", lesson());
        Vocabulary individual = vocabulary(2L, VocabularyScope.INDIVIDUAL, "Произношение 11.12.26", null);
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of(withLesson, individual));
        when(vocabularyRepository.countWordsByVocabularyIds(List.of(1L, 2L)))
                .thenReturn(List.of(wordCount(1L, 45L)));
        when(vocabularyStudentStatsRepository.findByStudentIdAndVocabularyIdIn(STUDENT_ID, List.of(1L, 2L)))
                .thenReturn(List.of(stats(1L, 6)));

        List<StudentVocabularyListItemResponse> items = studentVocabularyService.list(STUDENT_ID, null);

        assertThat(items).extracting("id").containsExactly(1L, 2L);

        StudentVocabularyListItemResponse first = items.get(0);
        assertThat(first.getTitle()).isEqualTo("Unit 5 - Food & Drinks");
        assertThat(first.getScope()).isEqualTo(VocabularyScope.SHARED);
        assertThat(first.getCourseId()).isEqualTo(COURSE_ID);
        assertThat(first.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(first.getLessonId()).isEqualTo(LESSON_ID);
        assertThat(first.getLessonTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(first.getWordCount()).isEqualTo(45L);
        assertThat(first.getStreak()).isEqualTo(6);

        StudentVocabularyListItemResponse second = items.get(1);
        assertThat(second.getScope()).isEqualTo(VocabularyScope.INDIVIDUAL);
        assertThat(second.getLessonId()).isNull();
        assertThat(second.getLessonTitle()).isNull();
        // Слов и строки статистики нет — нули.
        assertThat(second.getWordCount()).isZero();
        assertThat(second.getStreak()).isZero();
    }

    @Test
    void list_newestLast() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of());

        studentVocabularyService.list(STUDENT_ID, COURSE_ID);

        verify(vocabularyRepository).findAll(ArgumentMatchers.<Specification<Vocabulary>>any(),
                ArgumentMatchers.same(VocabularySpecifications.LIST_ORDER));
    }

    @Test
    void list_emptyResult_skipsAggregateQueries() {
        when(vocabularyRepository.findAll(ArgumentMatchers.<Specification<Vocabulary>>any(), any(Sort.class)))
                .thenReturn(List.of());

        List<StudentVocabularyListItemResponse> items = studentVocabularyService.list(STUDENT_ID, null);

        assertThat(items).isEmpty();
        verify(vocabularyRepository, never()).countWordsByVocabularyIds(anyList());
        verify(vocabularyStudentStatsRepository, never()).findByStudentIdAndVocabularyIdIn(any(), anyList());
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

    private static VocabularyStudentStats stats(Long vocabularyId, int streak) {
        return VocabularyStudentStats.builder()
                .studentId(STUDENT_ID)
                .vocabularyId(vocabularyId)
                .streak(streak)
                .longestStreak(9)
                .lastReviewDate(LocalDate.of(2026, 12, 27))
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
}
