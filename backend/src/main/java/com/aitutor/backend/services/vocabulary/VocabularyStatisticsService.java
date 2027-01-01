package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyStatisticsAttemptResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyStatisticsMonthResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyStatisticsResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyStatisticsStudentResponse;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.mappers.teacher.TeacherMapper;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyProgressRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import com.aitutor.backend.security.SecurityUtils;
import com.aitutor.backend.services.access.StudentAccessService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * История и статистика словаря у учителя (GET /vocabularies/{id}/statistics): месяцы с завершёнными
 * тренировками назначенных учеников, от новых к старым. Ученики — только свои (админ — все), по
 * алфавиту; не начинавшие на страницу не попадают. Итоги (streak, выучено, точность) считаются по
 * всему словарю и показываются в каждом месяце. Видимость словаря — то же правило, что у списка.
 */
@Service
@RequiredArgsConstructor
public class VocabularyStatisticsService {

    /** Ученики месяца по алфавиту — то же правило отображаемого имени, что у всего словаря. */
    private static final Comparator<VocabularyStatisticsStudentResponse> STUDENT_ROW_NAME_ORDER =
            Comparator.<VocabularyStatisticsStudentResponse, String>comparing(
                            row -> studentBriefDisplayName(row.getStudent()), String.CASE_INSENSITIVE_ORDER)
                    .thenComparing(row -> row.getStudent().getId());

    private static String studentBriefDisplayName(StudentBriefResponse brief) {
        String first = brief.getFirstName() == null ? "" : brief.getFirstName();
        String last = brief.getLastName() == null ? "" : brief.getLastName();
        String full = (first + " " + last).trim();
        return full.isEmpty() ? brief.getUserName() : full;
    }

    private final VocabularyAttemptRepository attemptRepository;
    private final VocabularyProgressRepository progressRepository;
    private final VocabularyStudentStatsRepository statsRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final StudentAccessService studentAccessService;
    private final VocabularyService vocabularyService;
    private final TeacherMapper teacherMapper;

    /** История и статистика словаря; studentId — опциональный фильтр (ученик должен быть своим). */
    @Transactional(readOnly = true)
    public VocabularyStatisticsResponse statistics(Long vocabularyId, Long userId, Long studentId) {
        if (studentId != null) {
            studentAccessService.assertTeacherOwnsStudent(userId, studentId);
        }
        Vocabulary vocabulary = vocabularyService.findVisible(vocabularyId, userId);

        // Свои ученики (админ — все): статистика только по ним, как в списке словарей.
        Set<Long> ownStudentIds = new HashSet<>((SecurityUtils.isAdmin()
                ? studentProfileRepository.findAll()
                : studentProfileRepository.findByTeacherId(userId)).stream()
                .map(profile -> profile.getUser().getId())
                .toList());

        List<VocabularyAttempt> attempts = (studentId == null
                ? attemptRepository.findByVocabularyIdAndCompletedAtIsNotNullOrderByCompletedAtDesc(vocabularyId)
                : attemptRepository.findByVocabularyIdAndStudentIdInAndCompletedAtIsNotNullOrderByCompletedAtDesc(
                        vocabularyId, List.of(studentId))).stream()
                .filter(attempt -> ownStudentIds.contains(attempt.getStudentId()))
                .toList();

        List<StudentBriefResponse> students = toBriefs(attempts.stream()
                .map(VocabularyAttempt::getStudentId).distinct().toList());

        return VocabularyStatisticsResponse.builder()
                .id(vocabulary.getId())
                .title(vocabulary.getTitle())
                .scope(vocabulary.getScope())
                .courseName(vocabulary.getCourse().getName())
                .lessonTitle(vocabulary.getLesson() != null ? vocabulary.getLesson().getTitle() : null)
                .wordCount(vocabulary.getWords().size())
                .students(students)
                .months(toMonths(vocabulary.getId(), attempts, students))
                .build();
    }

    /** Месяцы от новых к старым (вход уже отсортирован по completed_at DESC — порядок вставки сохраняем). */
    private List<VocabularyStatisticsMonthResponse> toMonths(Long vocabularyId, List<VocabularyAttempt> attempts,
                                                             List<StudentBriefResponse> students) {
        if (attempts.isEmpty()) {
            return List.of();
        }
        ZoneId zone = ZoneId.systemDefault();
        Map<YearMonth, Map<Long, List<VocabularyAttempt>>> byMonth = new LinkedHashMap<>();
        for (VocabularyAttempt attempt : attempts) {
            YearMonth month = YearMonth.from(attempt.getCompletedAt().atZone(zone));
            byMonth.computeIfAbsent(month, key -> new LinkedHashMap<>())
                    .computeIfAbsent(attempt.getStudentId(), key -> new ArrayList<>())
                    .add(attempt);
        }

        Map<Long, StudentBriefResponse> briefById = students.stream()
                .collect(Collectors.toMap(StudentBriefResponse::getId, Function.identity()));
        Totals totals = totals(vocabularyId, attempts);

        List<VocabularyStatisticsMonthResponse> months = new ArrayList<>(byMonth.size());
        for (Map.Entry<YearMonth, Map<Long, List<VocabularyAttempt>>> entry : byMonth.entrySet()) {
            List<VocabularyStatisticsStudentResponse> rows = entry.getValue().entrySet().stream()
                    .map(studentAttempts -> toStudentRow(briefById.get(studentAttempts.getKey()),
                            studentAttempts.getKey(), totals, studentAttempts.getValue()))
                    .sorted(STUDENT_ROW_NAME_ORDER)
                    .toList();
            months.add(VocabularyStatisticsMonthResponse.builder()
                    .year(entry.getKey().getYear())
                    .month(entry.getKey().getMonthValue())
                    .students(rows)
                    .build());
        }
        return months;
    }

    /** Строка ученика месяца: общие по словарю итоги и попытки месяца от новых к старым. */
    private VocabularyStatisticsStudentResponse toStudentRow(StudentBriefResponse brief, Long studentId,
                                                             Totals totals, List<VocabularyAttempt> attempts) {
        return VocabularyStatisticsStudentResponse.builder()
                .student(brief)
                .streak(totals.streaks().getOrDefault(studentId, 0))
                .learnedWords(totals.learned().getOrDefault(studentId, 0L))
                .accuracyPercent(totals.accuracy().get(studentId))
                .attempts(attempts.stream().map(this::toAttemptResponse).toList())
                .build();
    }

    /** Итоги по словарю: streak эффективный, выучено (Box 5), точность завершённых с итогом попыток. */
    private Totals totals(Long vocabularyId, List<VocabularyAttempt> attempts) {
        List<Long> studentIds = attempts.stream().map(VocabularyAttempt::getStudentId).distinct().toList();

        Map<Long, Integer> streaks = new HashMap<>();
        for (VocabularyStudentStats stats : statsRepository.findByVocabularyIdAndStudentIdIn(vocabularyId, studentIds)) {
            streaks.put(stats.getStudentId(), StudentVocabularyService.currentStreak(stats, LocalDate.now()));
        }

        Map<Long, Long> learned = new HashMap<>();
        for (VocabularyProgressRepository.VocabularyLearnedCount count :
                progressRepository.countLearnedByVocabulary(vocabularyId, studentIds)) {
            learned.put(count.getStudentId(), count.getLearnedCount());
        }

        // Точность — только по попыткам с подведённым итогом; у «Произношения» до проверки её нет.
        Map<Long, List<VocabularyAttempt>> scored = attempts.stream()
                .filter(attempt -> attempt.getStatus() == VocabularyAttemptStatus.COMPLETED)
                .collect(Collectors.groupingBy(VocabularyAttempt::getStudentId));
        Map<Long, Integer> accuracy = new HashMap<>();
        for (Map.Entry<Long, List<VocabularyAttempt>> entry : scored.entrySet()) {
            int correct = entry.getValue().stream().mapToInt(VocabularyAttempt::getCorrectWords).sum();
            int total = entry.getValue().stream().mapToInt(VocabularyAttempt::getTotalWords).sum();
            if (total > 0) {
                accuracy.put(entry.getKey(), VocabularyTrainingService.accuracyPercent(correct, total));
            }
        }
        return new Totals(streaks, learned, accuracy);
    }

    /** Строка тренировки: итоги только у «Новых слов» (COMPLETED), у «Произношения» до проверки их нет. */
    private VocabularyStatisticsAttemptResponse toAttemptResponse(VocabularyAttempt attempt) {
        boolean scored = attempt.getStatus() == VocabularyAttemptStatus.COMPLETED;
        return VocabularyStatisticsAttemptResponse.builder()
                .id(attempt.getId())
                .status(attempt.getStatus())
                .completedAt(attempt.getCompletedAt())
                .totalWords(attempt.getTotalWords())
                .correctWords(scored ? attempt.getCorrectWords() : null)
                .accuracyPercent(scored
                        ? VocabularyTrainingService.accuracyPercent(attempt.getCorrectWords(), attempt.getTotalWords())
                        : null)
                .build();
    }

    /** Ученики с историей по алфавиту — опции фильтра и имена строк; порядок один с маппером словаря. */
    private List<StudentBriefResponse> toBriefs(List<Long> studentIds) {
        if (studentIds.isEmpty()) {
            return List.of();
        }
        List<User> students = new ArrayList<>(userRepository.findAllById(studentIds));
        students.sort(VocabularyMapper.STUDENT_NAME_ORDER);
        return teacherMapper.toStudentBriefResponseList(students);
    }

    /** Итоги ученика по словарю: streak, выучено, точность. */
    private record Totals(Map<Long, Integer> streaks, Map<Long, Long> learned, Map<Long, Integer> accuracy) {
    }
}
