package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyStudentStats;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface VocabularyStudentStatsRepository extends JpaRepository<VocabularyStudentStats, Long> {

    /** Streak ученика по списку словарей одним запросом — колонка «Streak» без N+1. Словарь без строки в результат не попадает. */
    List<VocabularyStudentStats> findByStudentIdAndVocabularyIdIn(Long studentId, Collection<Long> vocabularyIds);

    /** Streak ученика по одному словарю — обновляется при завершении тренировки по сроку. */
    Optional<VocabularyStudentStats> findByStudentIdAndVocabularyId(Long studentId, Long vocabularyId);

    /** Streak учеников одного словаря одним запросом — страница статистики. */
    List<VocabularyStudentStats> findByVocabularyIdAndStudentIdIn(Long vocabularyId, Collection<Long> studentIds);
}
