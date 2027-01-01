package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface VocabularyProgressRepository extends JpaRepository<VocabularyProgress, Long> {

    /** Прогресс ученика по строкам словаря — для расчёта коробок после тренировки. */
    List<VocabularyProgress> findByStudentIdAndWordIdIn(Long studentId, Collection<Long> wordIds);

    /**
     * Выученные слова (Box 5) учеников одного словаря одним запросом — страница статистики.
     * Прогресс связан со строками словаря только по word_id, поэтому нативный SQL с соединением
     * (как в VocabularyWordRepository).
     */
    @Query(value = """
            SELECT p.student_id AS studentId, COUNT(*) AS learnedCount
            FROM vocabulary_progress p
            JOIN vocabulary_words w ON w.id = p.word_id
            WHERE w.vocabulary_id = :vocabularyId AND p.box = 5 AND p.student_id IN (:studentIds)
            GROUP BY p.student_id
            """, nativeQuery = true)
    List<VocabularyLearnedCount> countLearnedByVocabulary(@Param("vocabularyId") Long vocabularyId,
                                                          @Param("studentIds") Collection<Long> studentIds);

    /** Projection для countLearnedByVocabulary. */
    interface VocabularyLearnedCount {
        Long getStudentId();

        long getLearnedCount();
    }
}
