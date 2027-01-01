package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface VocabularyRepository extends JpaRepository<Vocabulary, Long>, JpaSpecificationExecutor<Vocabulary> {

    /** Словарь по id без удалённых — форма редактирования и обновление. */
    Optional<Vocabulary> findByIdAndDeletedAtIsNull(Long id);

    /**
     * Физическое удаление словарей одним запросом: каскад БД сносит строки слов, попытки с ответами,
     * прогресс и streak учеников (FK ON DELETE CASCADE, миграции 043–047). Массовое удаление.
     */
    @Modifying(clearAutomatically = true)
    @Query(value = "DELETE FROM vocabularies WHERE id IN (:ids)", nativeQuery = true)
    int deleteAllByIds(@Param("ids") Collection<Long> ids);

    /** Число слов по списку словарей одним запросом — колонка «Слов» без N+1. */
    @Query("""
            SELECT w.vocabulary.id AS vocabularyId, COUNT(w) AS wordCount
            FROM VocabularyWord w
            WHERE w.vocabulary.id IN :vocabularyIds
            GROUP BY w.vocabulary.id
            """)
    List<VocabularyWordCount> countWordsByVocabularyIds(@Param("vocabularyIds") Collection<Long> vocabularyIds);

    /**
     * Назначенные ученики по списку словарей одним запросом — только из переданных учеников
     * (для учителя это его ученики, для админа — все). Словарь без назначений в результат не попадает.
     */
    @Query("""
            SELECT v.id AS vocabularyId, s AS student
            FROM Vocabulary v JOIN v.students s
            WHERE v.id IN :vocabularyIds AND s.id IN :studentIds
            """)
    List<VocabularyAssignedStudent> findAssignedStudents(@Param("vocabularyIds") Collection<Long> vocabularyIds,
                                                         @Param("studentIds") Collection<Long> studentIds);

    /** Projection для countWordsByVocabularyIds. */
    interface VocabularyWordCount {
        Long getVocabularyId();
        Long getWordCount();
    }

    /** Projection для findAssignedStudents. */
    interface VocabularyAssignedStudent {
        Long getVocabularyId();
        User getStudent();
    }
}
