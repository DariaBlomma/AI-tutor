package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Словари ученика: список назначенных ему словарей со streak. Тренировка и изменения прогресса
 * (vocabulary_progress, vocabulary_attempts, vocabulary_student_stats) — отдельные этапы.
 */
@Service
@RequiredArgsConstructor
public class StudentVocabularyService {

    private final VocabularyRepository vocabularyRepository;
    private final VocabularyStudentStatsRepository vocabularyStudentStatsRepository;
    private final VocabularyMapper vocabularyMapper;

    /** Словари, назначенные ученику; courseId — опциональный фильтр. Новые внизу, как в списке учителя. */
    @Transactional(readOnly = true)
    public List<StudentVocabularyListItemResponse> list(Long studentId, Long courseId) {
        Specification<Vocabulary> spec = VocabularySpecifications.notDeleted()
                .and(VocabularySpecifications.assignedToStudent(studentId))
                .and(VocabularySpecifications.inCourse(courseId))
                .and(VocabularySpecifications.fetchCourseAndLesson());
        List<Vocabulary> vocabularies = vocabularyRepository.findAll(spec, VocabularySpecifications.LIST_ORDER);
        if (vocabularies.isEmpty()) {
            return List.of();
        }

        List<Long> vocabularyIds = vocabularies.stream().map(Vocabulary::getId).toList();
        Map<Long, Long> wordCounts =
                VocabularyAggregates.wordCountsById(vocabularyRepository.countWordsByVocabularyIds(vocabularyIds));
        // Строки статистики нет — ученик по сроку ещё не занимался, streak 0.
        Map<Long, Integer> streaks = vocabularyStudentStatsRepository.findByStudentIdAndVocabularyIdIn(studentId,
                        vocabularyIds).stream()
                .collect(Collectors.toMap(VocabularyStudentStats::getVocabularyId, VocabularyStudentStats::getStreak));

        return vocabularies.stream()
                .map(vocabulary -> vocabularyMapper.toStudentListItem(vocabulary,
                        wordCounts.getOrDefault(vocabulary.getId(), 0L),
                        streaks.getOrDefault(vocabulary.getId(), 0)))
                .toList();
    }
}
