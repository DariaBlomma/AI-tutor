package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface VocabularyAttemptRepository extends JpaRepository<VocabularyAttempt, Long> {

    /** Незаконченная попытка ученика по словарю — её и продолжаем; самая свежая, если их несколько. */
    Optional<VocabularyAttempt> findFirstByStudentIdAndVocabularyIdAndStatusOrderByStartedAtDesc(
            Long studentId, Long vocabularyId, VocabularyAttemptStatus status);

    /** Самая свежая попытка ученика по словарю в любом статусе — отчёт по ней, когда наступивших слов нет. */
    Optional<VocabularyAttempt> findFirstByStudentIdAndVocabularyIdOrderByStartedAtDesc(
            Long studentId, Long vocabularyId);

    /**
     * Advisory-лок старта попытки (до конца транзакции): одновременные POST одного ученика по одному
     * словарю выстраиваются в очередь, и второй запрос после ожидания видит начатую попытку, а не
     * создаёт вторую. Индекс 047 — жёсткая страховка, лок — чтобы гонка вообще не доходила до 23505.
     * У двухаргументной функции нет перегрузки (bigint, bigint) — приводим к integer.
     */
    @Query(value = "SELECT pg_advisory_xact_lock(CAST(:vocabularyId AS integer), CAST(:studentId AS integer))",
            nativeQuery = true)
    void lockAttemptCreation(@Param("vocabularyId") Long vocabularyId, @Param("studentId") Long studentId);

    /** Незавершённые попытки по списку словарей — признак «Продолжить» в списке ученика. */
    List<VocabularyAttempt> findByStudentIdAndVocabularyIdInAndStatusOrderByStartedAtDesc(
            Long studentId, Collection<Long> vocabularyIds, VocabularyAttemptStatus status);

    /** Попытка ученика (чужая — как несуществующая). */
    Optional<VocabularyAttempt> findByIdAndStudentId(Long id, Long studentId);

    /** Старейшая попытка ученика на проверке по словарю — с неё начинается проверка «Произношения». */
    Optional<VocabularyAttempt> findFirstByVocabularyIdAndStudentIdAndStatusOrderByStartedAtAsc(
            Long vocabularyId, Long studentId, VocabularyAttemptStatus status);

    /**
     * Ученики с попытками на проверке по списку словарей (пары без дублей) — признак кнопки
     * проверки в строке списка учителя. Ученики — только свои запрашивающего (админу — все).
     */
    @Query(value = """
            SELECT DISTINCT a.vocabulary_id AS vocabularyId, a.student_id AS studentId
            FROM vocabulary_attempts a
            WHERE a.status = 'PENDING_REVIEW'
              AND a.vocabulary_id IN (:vocabularyIds)
              AND a.student_id IN (:studentIds)
            """, nativeQuery = true)
    List<VocabularyPendingReview> findPendingReview(@Param("vocabularyIds") Collection<Long> vocabularyIds,
                                                    @Param("studentIds") Collection<Long> studentIds);

    /** Projection для findPendingReview: у какого словаря чей ученик ждёт проверки. */
    interface VocabularyPendingReview {
        Long getVocabularyId();

        Long getStudentId();
    }

    /**
     * Пересчёт итогов попыток после удаления строк словаря (FK CASCADE снёс их ответы):
     * total_words и correct_words — по оставшимся ответам. «Произношение» до отметок — 0.
     */
    @Modifying
    @Query(value = """
            UPDATE vocabulary_attempts a
            SET total_words = sub.cnt, correct_words = COALESCE(sub.correct, 0)
            FROM (SELECT attempt_id, COUNT(*) AS cnt,
                         COUNT(*) FILTER (WHERE is_correct IS TRUE) AS correct
                  FROM vocabulary_attempt_words
                  WHERE attempt_id IN (:attemptIds)
                  GROUP BY attempt_id) sub
            WHERE a.id = sub.attempt_id
            """, nativeQuery = true)
    int recalculateTotals(@Param("attemptIds") Collection<Long> attemptIds);

    /**
     * Завершённые попытки словаря (в любом статусе после IN_PROGRESS — у брошенных completed_at
     * пуст) — страница статистики у учителя. Индекс (vocabulary_id, completed_at DESC) — 045.
     */
    List<VocabularyAttempt> findByVocabularyIdAndCompletedAtIsNotNullOrderByCompletedAtDesc(Long vocabularyId);

    /** То же по списку учеников (фильтр «Ученик» на странице статистики). */
    List<VocabularyAttempt> findByVocabularyIdAndStudentIdInAndCompletedAtIsNotNullOrderByCompletedAtDesc(
            Long vocabularyId, Collection<Long> studentIds);
}
