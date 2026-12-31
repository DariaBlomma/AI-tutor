package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface VocabularyProgressRepository extends JpaRepository<VocabularyProgress, Long> {

    /** Прогресс ученика по строкам словаря — для расчёта коробок после тренировки. */
    List<VocabularyProgress> findByStudentIdAndWordIdIn(Long studentId, Collection<Long> wordIds);
}
