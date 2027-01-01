package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyWord;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

@Repository
public interface VocabularyWordRepository extends JpaRepository<VocabularyWord, Long> {

    /**
     * Слова словаря, которые ученик тренирует сейчас: у слова есть прогресс и срок наступил, ИЛИ слова
     * ещё не трогали, а весь словарь для ученика новый (первый раунд — доступно до WORDS_PER_ATTEMPT сразу;
     * словарь уже начат — новое слово ждёт ближайшего раунда повторения). Порядок — как в словаре;
     * ограничение — Pageable. Нативный SQL: соединение с прогрессом по несвязанным таблицам с условием в ON.
     */
    @Query(value = """
            SELECT w.* FROM vocabulary_words w
            LEFT JOIN vocabulary_progress p ON p.word_id = w.id AND p.student_id = :studentId
            WHERE w.vocabulary_id = :vocabularyId
              AND ( (p.id IS NOT NULL AND p.next_review_date IS NOT NULL AND p.next_review_date <= :today)
                 OR (p.id IS NULL AND NOT EXISTS (
                     SELECT 1 FROM vocabulary_progress p2
                     JOIN vocabulary_words w2 ON w2.id = p2.word_id
                     WHERE p2.student_id = :studentId AND w2.vocabulary_id = w.vocabulary_id)) )
              AND (:requireTranslation = false OR w.translation IS NOT NULL)
            ORDER BY w.sort_order ASC, w.id ASC
            """, nativeQuery = true)
    List<VocabularyWord> findDueForStudent(@Param("studentId") Long studentId,
                                           @Param("vocabularyId") Long vocabularyId,
                                           @Param("today") LocalDate today,
                                           @Param("requireTranslation") boolean requireTranslation,
                                           Pageable pageable);

    /** Число слов с наступившим сроком по списку словарей одним запросом — состояние кнопки «Пройти». */
    @Query(value = """
            SELECT w.vocabulary_id AS vocabularyId, COUNT(w.id) AS dueCount
            FROM vocabulary_words w
            JOIN vocabularies v ON v.id = w.vocabulary_id
            LEFT JOIN vocabulary_progress p ON p.word_id = w.id AND p.student_id = :studentId
            WHERE w.vocabulary_id IN (:vocabularyIds)
              AND ( (p.id IS NOT NULL AND p.next_review_date IS NOT NULL AND p.next_review_date <= :today)
                 OR (p.id IS NULL AND NOT EXISTS (
                     SELECT 1 FROM vocabulary_progress p2
                     JOIN vocabulary_words w2 ON w2.id = p2.word_id
                     WHERE p2.student_id = :studentId AND w2.vocabulary_id = w.vocabulary_id)) )
              AND (v.mode = 'PRONUNCIATION' OR w.translation IS NOT NULL)
            GROUP BY w.vocabulary_id
            """, nativeQuery = true)
    List<VocabularyDueCount> countDueForStudent(@Param("studentId") Long studentId,
                                                @Param("vocabularyIds") Collection<Long> vocabularyIds,
                                                @Param("today") LocalDate today);

    /** Projection для countDueForStudent. */
    interface VocabularyDueCount {
        Long getVocabularyId();
        long getDueCount();
    }
}
