package com.aitutor.backend.repositories;

import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Каталог экзамен-механик (таблица exam_mechanics). Версии одной механики связываются
 * mechanic_key; архив — status=ARCHIVED; удаление — soft-delete через deleted_at.
 * Список с гибкими фильтрами (examType/year/status) строится через JpaSpecificationExecutor.
 */
@Repository
public interface ExamMechanicRepository extends JpaRepository<ExamMechanic, Long>,
        JpaSpecificationExecutor<ExamMechanic> {

    Optional<ExamMechanic> findByIdAndDeletedAtIsNull(Long id);

    /** Drop-down: только ACTIVE указанного examType и года. */
    List<ExamMechanic> findByExamTypeAndExamYearAndStatusAndDeletedAtIsNullOrderByExamTaskNumberAsc(
            ExamType examType, Integer examYear, ExamMechanicStatus status);

    /** Drop-down без указания года: все ACTIVE указанного examType (год выбирает сервис). */
    List<ExamMechanic> findByExamTypeAndStatusAndDeletedAtIsNullOrderByExamYearDescExamTaskNumberAsc(
            ExamType examType, ExamMechanicStatus status);

    /** Последний (максимальный) ACTIVE-год для examType — дефолт для drop-down, если год не передан. */
    @Query("""
            SELECT MAX(m.examYear) FROM ExamMechanic m
            WHERE m.examType = :examType
              AND m.status = com.aitutor.backend.enums.ExamMechanicStatus.ACTIVE
              AND m.deletedAt IS NULL
            """)
    Optional<Integer> findLatestActiveYear(@Param("examType") ExamType examType);

    /** Уникальность версии в рамках (mechanic_key, examYear) среди неудалённых. */
    boolean existsByMechanicKeyAndExamYearAndDeletedAtIsNull(String mechanicKey, Integer examYear);

    boolean existsByMechanicKeyAndExamYearAndIdNotAndDeletedAtIsNull(String mechanicKey, Integer examYear, Long id);
}
