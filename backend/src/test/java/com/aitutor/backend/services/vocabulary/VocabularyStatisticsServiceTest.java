package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyStatisticsResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyAttemptKind;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.mappers.teacher.TeacherMapperImpl;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyProgressRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyProgressRepository.VocabularyLearnedCount;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Статистика словаря у учителя: месяцы от новых к старым, итоги в каждом месяце, попытки
 * с итогом только у «Новых слов», свои ученики, алфавитный порядок и фильтр по ученику.
 */
@ExtendWith(MockitoExtension.class)
class VocabularyStatisticsServiceTest {

    private static final Long TEACHER_ID = 10L;
    private static final Long KARINA_ID = 20L;
    private static final Long ALEXEY_ID = 21L;
    private static final Long VOCABULARY_ID = 100L;
    private static final Long COURSE_ID = 5L;

    @Mock
    private VocabularyAttemptRepository attemptRepository;
    @Mock
    private VocabularyProgressRepository progressRepository;
    @Mock
    private VocabularyStudentStatsRepository statsRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;
    @Mock
    private UserRepository userRepository;

    private VocabularyStatisticsService statisticsService;
    private VocabularyService vocabularyService;
    private Vocabulary vocabulary;

    @BeforeEach
    void setUp() {
        // Видимость словаря — не предмет этого теста: замок VocabularyService отдаёт общий словарь.
        vocabularyService = mock(VocabularyService.class);
        vocabulary = vocabulary();
        lenient().when(vocabularyService.findVisible(VOCABULARY_ID, TEACHER_ID)).thenReturn(vocabulary);
        statisticsService = new VocabularyStatisticsService(attemptRepository, progressRepository,
                statsRepository, studentProfileRepository, userRepository,
                mock(StudentAccessService.class), vocabularyService, new TeacherMapperImpl());
        // Учитель (не админ): SecurityUtils.isAdmin() видит отсутствие ROLE_ADMIN.
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "teacher", "n/a", List.of(new SimpleGrantedAuthority("ROLE_TEACHER"))));
        when(studentProfileRepository.findByTeacherId(TEACHER_ID))
                .thenReturn(List.of(studentProfile(KARINA_ID), studentProfile(ALEXEY_ID)));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void statistics_buildsMonthsFromNewestToOldest_withTotalsInEveryMonth() {
        when(attemptRepository.findByVocabularyIdAndCompletedAtIsNotNullOrderByCompletedAtDesc(VOCABULARY_ID))
                .thenReturn(List.of(
                        attempt(1L, KARINA_ID, "2026-12-27T14:30:00Z", VocabularyAttemptStatus.COMPLETED, 12, 10),
                        attempt(2L, ALEXEY_ID, "2026-12-27T10:00:00Z", VocabularyAttemptStatus.COMPLETED, 5, 5),
                        attempt(3L, KARINA_ID, "2026-12-24T11:00:00Z", VocabularyAttemptStatus.COMPLETED, 10, 8),
                        // «Произношение» до проверки учителя: итогов нет.
                        attempt(4L, KARINA_ID, "2026-12-20T09:00:00Z", VocabularyAttemptStatus.PENDING_REVIEW, 10, 0),
                        attempt(5L, KARINA_ID, "2026-11-30T09:00:00Z", VocabularyAttemptStatus.COMPLETED, 5, 4)));
        when(statsRepository.findByVocabularyIdAndStudentIdIn(VOCABULARY_ID, List.of(KARINA_ID, ALEXEY_ID)))
                .thenReturn(List.of(
                        stats(KARINA_ID, 6, LocalDate.now()),
                        stats(ALEXEY_ID, 3, LocalDate.now().minusDays(2))));
        when(progressRepository.countLearnedByVocabulary(VOCABULARY_ID, List.of(KARINA_ID, ALEXEY_ID)))
                .thenReturn(List.of(learned(KARINA_ID, 23)));
        when(userRepository.findAllById(List.of(KARINA_ID, ALEXEY_ID)))
                .thenReturn(List.of(student(KARINA_ID, "Карина", "Иванова"), student(ALEXEY_ID, "Алексей", "Петров")));

        VocabularyStatisticsResponse response = statisticsService.statistics(VOCABULARY_ID, TEACHER_ID, null);

        assertThat(response.getTitle()).isEqualTo("Unit 5 - Food & Drinks");
        assertThat(response.getCourseName()).isEqualTo("A2+ — B1");
        assertThat(response.getLessonTitle()).isEqualTo("Lesson 1. All Tenses");
        assertThat(response.getWordCount()).isEqualTo(2);

        // Ученики с историей — по алфавиту.
        assertThat(response.getStudents()).extracting("id").containsExactly(ALEXEY_ID, KARINA_ID);

        // Декабрь — оба, попытки от новых к старым; ноябрь — только Карина.
        assertThat(response.getMonths()).hasSize(2);
        var december = response.getMonths().get(0);
        assertThat(december.getMonth()).isEqualTo(12);
        assertThat(december.getStudents()).extracting(row -> row.getStudent().getId())
                .containsExactly(ALEXEY_ID, KARINA_ID);
        var november = response.getMonths().get(1);
        assertThat(november.getMonth()).isEqualTo(11);
        assertThat(november.getStudents()).extracting(row -> row.getStudent().getId())
                .containsExactly(KARINA_ID);

        // Итоги Карины одинаковы в обоих месяцах: точность по завершённым с итогом (18/32), выучено 23.
        var karinaDecember = december.getStudents().get(1);
        assertThat(karinaDecember.getStreak()).isEqualTo(6);
        assertThat(karinaDecember.getLearnedWords()).isEqualTo(23);
        // Точность по всем завершённым с итогом попыткам словаря, включая ноябрьскую: (10+8+4)/(12+10+5).
        assertThat(karinaDecember.getAccuracyPercent()).isEqualTo(81);
        assertThat(karinaDecember.getAttempts()).extracting("id").containsExactly(1L, 3L, 4L);
        assertThat(karinaDecember.getAttempts().get(0).getCorrectWords()).isEqualTo(10);
        assertThat(karinaDecember.getAttempts().get(0).getAccuracyPercent()).isEqualTo(83);
        // «Произношение» до проверки — без итогов.
        assertThat(karinaDecember.getAttempts().get(2).getCorrectWords()).isNull();
        assertThat(karinaDecember.getAttempts().get(2).getAccuracyPercent()).isNull();
        var karinaNovember = november.getStudents().get(0);
        assertThat(karinaNovember.getStreak()).isEqualTo(6);
        assertThat(karinaNovember.getAccuracyPercent()).isEqualTo(81);
        assertThat(karinaNovember.getAttempts().get(0).getAccuracyPercent()).isEqualTo(80);

        // Алексей: попытка с итогом есть, но строка статистики с разрывом — streak 0, точность 100.
        var alexey = december.getStudents().get(0);
        assertThat(alexey.getStreak()).isZero();
        assertThat(alexey.getLearnedWords()).isZero();
        assertThat(alexey.getAccuracyPercent()).isEqualTo(100);
    }

    @Test
    void statistics_filteredByStudent_queriesOnlyHisAttempts() {
        when(attemptRepository.findByVocabularyIdAndStudentIdInAndCompletedAtIsNotNullOrderByCompletedAtDesc(
                VOCABULARY_ID, List.of(KARINA_ID)))
                .thenReturn(List.of(
                        attempt(1L, KARINA_ID, "2026-12-27T14:30:00Z", VocabularyAttemptStatus.COMPLETED, 12, 10)));
        when(statsRepository.findByVocabularyIdAndStudentIdIn(VOCABULARY_ID, List.of(KARINA_ID))).thenReturn(List.of());
        when(progressRepository.countLearnedByVocabulary(VOCABULARY_ID, List.of(KARINA_ID))).thenReturn(List.of());
        when(userRepository.findAllById(List.of(KARINA_ID))).thenReturn(List.of(student(KARINA_ID, "Карина", "Иванова")));

        VocabularyStatisticsResponse response = statisticsService.statistics(VOCABULARY_ID, TEACHER_ID, KARINA_ID);

        assertThat(response.getStudents()).extracting("id").containsExactly(KARINA_ID);
        assertThat(response.getMonths()).hasSize(1);
        assertThat(response.getMonths().get(0).getStudents().get(0).getAccuracyPercent()).isEqualTo(83);
    }

    @Test
    void statistics_noCompletedAttempts_returnsEmptyStudentsAndMonths() {
        when(attemptRepository.findByVocabularyIdAndCompletedAtIsNotNullOrderByCompletedAtDesc(VOCABULARY_ID))
                .thenReturn(List.of());

        VocabularyStatisticsResponse response = statisticsService.statistics(VOCABULARY_ID, TEACHER_ID, null);

        assertThat(response.getStudents()).isEmpty();
        assertThat(response.getMonths()).isEmpty();
        assertThat(response.getWordCount()).isEqualTo(2);
    }

    // ---------- helpers ----------

    private static Vocabulary vocabulary() {
        return Vocabulary.builder()
                .id(VOCABULARY_ID)
                .course(Course.builder().id(COURSE_ID).name("A2+ — B1").build())
                .lesson(Lesson.builder()
                        .title("Lesson 1. All Tenses").course(Course.builder().id(COURSE_ID).build()).build())
                .mode(VocabularyMode.NEW_WORDS)
                .scope(VocabularyScope.SHARED)
                .title("Unit 5 - Food & Drinks")
                .createdBy(User.builder().id(TEACHER_ID).role(UserRole.TEACHER).build())
                .words(new ArrayList<>(List.of(new VocabularyWord(), new VocabularyWord())))
                .build();
    }

    private static VocabularyAttempt attempt(Long id, Long studentId, String completedAt,
                                             VocabularyAttemptStatus status, int totalWords, int correctWords) {
        return VocabularyAttempt.builder()
                .id(id)
                .studentId(studentId)
                .vocabulary(vocabulary())
                .kind(VocabularyAttemptKind.REVIEW)
                .status(status)
                .startedAt(Instant.parse(completedAt).minusSeconds(300))
                .completedAt(Instant.parse(completedAt))
                .totalWords(totalWords)
                .correctWords(correctWords)
                .build();
    }

    private static VocabularyStudentStats stats(Long studentId, int streak, LocalDate lastReviewDate) {
        return VocabularyStudentStats.builder()
                .studentId(studentId)
                .vocabularyId(VOCABULARY_ID)
                .streak(streak)
                .longestStreak(9)
                .lastReviewDate(lastReviewDate)
                .build();
    }

    private static VocabularyProgressRepository.VocabularyLearnedCount learned(Long studentId, long count) {
        return new VocabularyLearnedCount() {
            @Override
            public Long getStudentId() {
                return studentId;
            }

            @Override
            public long getLearnedCount() {
                return count;
            }
        };
    }

    private static User student(Long id, String firstName, String lastName) {
        return User.builder().id(id).userName("student" + id)
                .firstName(firstName).lastName(lastName).role(UserRole.STUDENT).build();
    }

    private static StudentProfile studentProfile(Long studentId) {
        return StudentProfile.builder().user(student(studentId, "Имя", "Фамилия")).build();
    }
}
