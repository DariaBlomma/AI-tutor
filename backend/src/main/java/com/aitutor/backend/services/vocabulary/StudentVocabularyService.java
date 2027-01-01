package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyWordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Словари ученика: список назначенных ему словарей со streak и состоянием кнопки «Пройти»
 * (незаконченная попытка или число слов с наступившим сроком). Само прохождение — VocabularyTrainingService.
 */
@Service
@RequiredArgsConstructor
public class StudentVocabularyService {

    private final VocabularyRepository vocabularyRepository;
    private final VocabularyWordRepository vocabularyWordRepository;
    private final VocabularyAttemptRepository vocabularyAttemptRepository;
    private final VocabularyStudentStatsRepository vocabularyStudentStatsRepository;
    private final VocabularyMapper vocabularyMapper;

    /** Словари, назначенные ученику; courseId, scope и mode — опциональные фильтры. Новые внизу, как в списке учителя. */
    @Transactional(readOnly = true)
    public List<StudentVocabularyListItemResponse> list(Long studentId, Long courseId,
                                                        VocabularyScope scope, VocabularyMode mode) {
        Specification<Vocabulary> spec = VocabularySpecifications.notDeleted()
                .and(VocabularySpecifications.assignedToStudent(studentId))
                .and(VocabularySpecifications.hasScope(scope))
                .and(VocabularySpecifications.hasMode(mode))
                .and(VocabularySpecifications.inCourse(courseId))
                .and(VocabularySpecifications.fetchCourseAndLesson());
        List<Vocabulary> vocabularies = vocabularyRepository.findAll(spec, VocabularySpecifications.LIST_ORDER);
        if (vocabularies.isEmpty()) {
            return List.of();
        }

        List<Long> vocabularyIds = vocabularies.stream().map(Vocabulary::getId).toList();
        LocalDate today = LocalDate.now();
        Map<Long, Long> wordCounts =
                VocabularyAggregates.wordCountsById(vocabularyRepository.countWordsByVocabularyIds(vocabularyIds));
        // Слова с наступившим сроком; словарь без таких в карту не попадает — 0 (на сегодня всё).
        Map<Long, Long> dueCounts = VocabularyAggregates.dueCountsById(
                vocabularyWordRepository.countDueForStudent(studentId, vocabularyIds, today));
        Map<Long, VocabularyStudentStats> statsByVocabulary = vocabularyStudentStatsRepository
                .findByStudentIdAndVocabularyIdIn(studentId, vocabularyIds).stream()
                .collect(Collectors.toMap(VocabularyStudentStats::getVocabularyId, stats -> stats));
        // Незаконченная попытка — её и продолжаем; запрос отсортирован по свежести, оставляем первую.
        Map<Long, Long> activeAttemptIds = new HashMap<>();
        for (VocabularyAttempt attempt : vocabularyAttemptRepository.findByStudentIdAndVocabularyIdInAndStatusOrderByStartedAtDesc(
                studentId, vocabularyIds, VocabularyAttemptStatus.IN_PROGRESS)) {
            activeAttemptIds.putIfAbsent(attempt.getVocabulary().getId(), attempt.getId());
        }

        return vocabularies.stream()
                .map(vocabulary -> vocabularyMapper.toStudentListItem(vocabulary,
                        wordCounts.getOrDefault(vocabulary.getId(), 0L),
                        currentStreak(statsByVocabulary.get(vocabulary.getId()), today),
                        dueCounts.getOrDefault(vocabulary.getId(), 0L),
                        activeAttemptIds.get(vocabulary.getId())))
                .toList();
    }

    /** Streak без строки статистики — 0; с разрывом (последняя тренировка раньше вчера) — тоже 0. */
    static int currentStreak(VocabularyStudentStats stats, LocalDate today) {
        if (stats == null) {
            return 0;
        }
        boolean broken = stats.getLastReviewDate() != null && stats.getLastReviewDate().isBefore(today.minusDays(1));
        return broken ? 0 : stats.getStreak();
    }
}
