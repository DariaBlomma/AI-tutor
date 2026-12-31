package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyStudentStats;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface VocabularyStudentStatsRepository extends JpaRepository<VocabularyStudentStats, Long> {

    /** Streak ученика по списку словарей одним запросом — колонка «Streak» без N+1. Словарь без строки в результат не попадает. */
    List<VocabularyStudentStats> findByStudentIdAndVocabularyIdIn(Long studentId, Collection<Long> vocabularyIds);
}
