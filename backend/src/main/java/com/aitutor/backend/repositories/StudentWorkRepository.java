package com.aitutor.backend.repositories;

import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Repository
public interface StudentWorkRepository extends JpaRepository<StudentWork, Long>, JpaSpecificationExecutor<StudentWork> {

    Optional<StudentWork> findByIdAndDeletedAtIsNull(Long id);

    /** Активные (не удалённые) назначения ученика: свежие сверху — список «Мои задания». */
    List<StudentWork> findByStudentIdAndDeletedAtIsNullOrderByCreatedAtDesc(Long studentId);

    /** Пагинация «Моих заданий» с сортировкой на уровне БД (см. SORT_WHITELIST в сервисе). */
    Page<StudentWork> findByStudentIdAndDeletedAtIsNull(Long studentId, Pageable pageable);

    /** Пагинация с фильтрацией по дедлайну (используется для UI-пресетов: Сегодня, Неделя, Месяц). */
    @Query("""
            SELECT sw FROM StudentWork sw
            WHERE sw.student.id = :studentId
              AND sw.deletedAt IS NULL
              AND (:deadlineFrom IS NULL OR sw.deadline >= :deadlineFrom)
              AND (:deadlineTo IS NULL OR sw.deadline <= :deadlineTo)
            """)
    Page<StudentWork> findByStudentIdAndDeletedAtIsNullWithDeadlineFilter(
            @Param("studentId") Long studentId,
            @Param("deadlineFrom") Instant deadlineFrom,
            @Param("deadlineTo") Instant deadlineTo,
            Pageable pageable);

    /**
     * Активные назначения ученика (ASSIGNED / IN_PROGRESS) — база для краткого прогресса:
     * COMPLETED / EXPIRED / CANCELLED в «2 из 5» не учитываются (только актуальные по времени).
     */
    List<StudentWork> findActiveByStudent(Long studentId);

    /** То же, но списком id — чтобы агрегаты по прогрессу одним запросом (см. ProgressOverviewDto). */
    @Query("""
            SELECT sw.id FROM StudentWork sw
            WHERE sw.student.id = :studentId
              AND sw.deletedAt IS NULL
              AND sw.status IN (com.aitutor.backend.enums.TaskAssignmentStatus.ASSIGNED,
                                com.aitutor.backend.enums.TaskAssignmentStatus.IN_PROGRESS)
            """)
    List<Long> findActiveWorkIds(@Param("studentId") Long studentId);

    /** Активные назначения ученика по конкретному заданию — проверка дубля при назначении. */
    @Query("""
            SELECT sw FROM StudentWork sw
            WHERE sw.student.id = :studentId
              AND sw.task.id = :taskId
              AND sw.deletedAt IS NULL
              AND sw.status IN (com.aitutor.backend.enums.TaskAssignmentStatus.ASSIGNED,
                                com.aitutor.backend.enums.TaskAssignmentStatus.IN_PROGRESS)
            """)
    List<StudentWork> findActiveByStudentAndTask(@Param("studentId") Long studentId,
                                                 @Param("taskId") Long taskId);

    /**
     * Есть ли у задания незавершённые назначения (ASSIGNED / IN_PROGRESS) — блокировка
     * содержательных полей при редактировании (TaskService#update). Удалённые (CANCELLED-soft) не считаем.
     */
    boolean existsByTaskIdAndDeletedAtIsNullAndStatusIn(Long taskId, Set<TaskAssignmentStatus> statuses);

    /**
     * Список активных назначений для задания — для UI учителя (список учеников).
     * Только ACTIVE (ASSIGNED / IN_PROGRESS), без удалённых.
     */
    List<StudentWork> findByTaskIdAndDeletedAtIsNullAndStatusIn(Long taskId, Set<TaskAssignmentStatus> statuses);

    /**
     * Есть ли у задания сдачи (COMPLETED). deletedAt НЕ фильтруем: удалённое назначение
     * не отменяет того, что ученик уже решал задание и видел его текст и ответы.
     */
    boolean existsByTaskIdAndStatus(Long taskId, TaskAssignmentStatus status);

    /** Множество task_id с активным назначением — пакетная проверка дублей при назначении. */
    @Query("""
            SELECT sw.task.id FROM StudentWork sw
            WHERE sw.student.id = :studentId
              AND sw.task.id IN :taskIds
              AND sw.deletedAt IS NULL
              AND sw.status IN (com.aitutor.backend.enums.TaskAssignmentStatus.ASSIGNED,
                                com.aitutor.backend.enums.TaskAssignmentStatus.IN_PROGRESS)
            """)
    Set<Long> findActiveTaskIds(@Param("studentId") Long studentId,
                                @Param("taskIds") List<Long> taskIds);

    /**
     * Автоперевод в EXPIRED: просроченные активные назначения с дедлайном.
     * Условие по статусу защищает от перезаписи COMPLETED, если задание сдали в последний момент.
     */
    @Modifying(clearAutomatically = true)
    @Query("""
            UPDATE StudentWork sw
            SET sw.status = com.aitutor.backend.enums.TaskAssignmentStatus.EXPIRED
            WHERE sw.deletedAt IS NULL
              AND sw.deadline IS NOT NULL
              AND sw.deadline < :now
              AND sw.status IN (com.aitutor.backend.enums.TaskAssignmentStatus.ASSIGNED,
                                com.aitutor.backend.enums.TaskAssignmentStatus.IN_PROGRESS)
            """)
    int expireOverdue(@Param("now") Instant now);
}
