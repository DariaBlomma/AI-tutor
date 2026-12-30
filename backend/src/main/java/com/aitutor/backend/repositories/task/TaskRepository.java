package com.aitutor.backend.repositories.task;

import com.aitutor.backend.entities.Task;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Графы методов ниже намеренно не содержат items. items — bag (List без @OrderColumn): при join fetch
 * вместе с другими коллекциями Hibernate не убирает дубли строк, и каждый пункт попадал в task.getItems()
 * по разу на каждую комбинацию типа/темы/уровня задания (у смешанного задания — дважды). Пункты
 * грузятся отдельным запросом при обращении к task.getItems() — внутри транзакции сервиса,
 * батчами (@BatchSize на Task.items), чтобы список банка не делал запрос на каждое задание.
 */
@Repository
public interface TaskRepository extends JpaRepository<Task, Long>, JpaSpecificationExecutor<Task> {

    /** Темы, типы и уровни — для детальной карточки задания; пункты — лениво. */
    @EntityGraph(attributePaths = {"topics", "taskTypes", "levels"})
    Optional<Task> findWithRelationsById(Long id);

    /** Тот же граф по публичному id (T-000123) — для страницы детального просмотра. */
    @EntityGraph(attributePaths = {"topics", "taskTypes", "levels"})
    Optional<Task> findWithRelationsByPublicId(String publicId);

    /**
     * Пересчёт флага is_mixed после изменений в справочнике типов (деактивация/удаление типа).
     * Смешанным считается задание с 2+ АКТИВНЫМИ типами (неактивные/soft-deleted не считаются):
     * иначе деактивация одного из двух типов навсегда «ломает» строгий поиск по заданию.
     */
    @Modifying
    @Query("UPDATE Task t SET t.isMixed = CASE " +
            "WHEN (SELECT COUNT(tt) FROM Task t2 JOIN t2.taskTypes tt WHERE t2 = t AND tt.isActive = TRUE AND tt.deletedAt IS NULL) > 1 THEN true " +
            "ELSE false END " +
            "WHERE t.deletedAt IS NULL")
    void recalculateMixedFlags();

    /** Точечный пересчёт is_mixed для одного задания — вызывается при привязке/отвязке типов в TaskService. */
    @Modifying
    @Query("""
            UPDATE Task t SET t.isMixed = (
                SELECT COUNT(tt) FROM Task t2 JOIN t2.taskTypes tt
                WHERE t2 = t AND tt.isActive = TRUE AND tt.deletedAt IS NULL
            ) >= 2
            WHERE t.id = :taskId
            """)
    void recalculateMixedFlag(@Param("taskId") Long taskId);

    /** Список с темами, типами и уровнями за фиксированное число запросов — против N+1 в банке заданий. */
    @EntityGraph(attributePaths = {"topics", "taskTypes", "levels"})
    List<Task> findAllByIdIn(List<Long> ids);

    /** Задания банка для секции TASKS урока: только неудалённые. */
    List<Task> findAllByIdInAndDeletedAtIsNull(List<Long> ids);

    /**
     * Пагинированный вариант: тот же граф, но только для id текущей страницы.
     * COUNT-запрос считает сами задания (distinct по task), без раздувания collection-join'ами.
     */
    @EntityGraph(attributePaths = {"topics", "taskTypes", "levels"})
    @Query(value = "SELECT t FROM Task t WHERE t.id IN :ids",
           countQuery = "SELECT COUNT(t) FROM Task t WHERE t.id IN :ids")
    Page<Task> findPageByIdIn(@Param("ids") List<Long> ids, Pageable pageable);

    /**
     * «Живая» ли ссылка на аудиофайл: действующее задание либо мягко удалённое, по которому
     * остались работы учеников (аудио в их работах и истории должно продолжать играть).
     * Идёт по индексу выражения (context->>'audioUrl'), миграция 018.
     */
    @Query(value = """
            SELECT EXISTS(
                SELECT 1 FROM tasks t
                WHERE t.context->>'audioUrl' = :url
                  AND (t.deleted_at IS NULL
                       OR EXISTS (SELECT 1 FROM student_work sw WHERE sw.task_id = t.id)))
            """, nativeQuery = true)
    boolean existsLiveReferenceByAudioUrl(@Param("url") String url);

    /** Все аудио-URL с живыми ссылками — один запрос вместо по одному на файл в cleanup. */
    @Query(value = """
            SELECT DISTINCT t.context->>'audioUrl'
            FROM tasks t
            WHERE t.context->>'audioUrl' LIKE :prefix
              AND (t.deleted_at IS NULL
                   OR EXISTS (SELECT 1 FROM student_work sw WHERE sw.task_id = t.id))
            """, nativeQuery = true)
    List<String> findLiveReferencedAudioUrls(@Param("prefix") String prefix);

    /**
     * Есть ли у ученика назначение (не удалённое) на задание с этим аудио — доступ ученика
     * к загруженному файлу. Удалённое задание не исключаем: свои работы по нему ученик открывает и дальше.
     */
    @Query(value = """
            SELECT EXISTS(
                SELECT 1 FROM tasks t
                JOIN student_work sw ON sw.task_id = t.id AND sw.deleted_at IS NULL
                WHERE t.context->>'audioUrl' = :url AND sw.student_id = :studentId)
            """, nativeQuery = true)
    boolean existsStudentWorkByAudioUrl(@Param("url") String url, @Param("studentId") Long studentId);

    /**
     * «Живая» ли ссылка на картинку из массива tasks.context.imageUrls: действующее задание
     * либо мягко удалённое, по которому остались работы учеников. Проверка вхождения элемента
     * в JSONB-массив идёт по GIN-индексу (jsonb_path_ops), миграция 026. Оператор `?` здесь
     * нельзя: Spring Data парсит его как позиционный параметр — используем функцию jsonb_exists.
     */
    @Query(value = """
            SELECT EXISTS(
                SELECT 1 FROM tasks t
                WHERE jsonb_exists(t.context->'imageUrls', :url)
                  AND (t.deleted_at IS NULL
                       OR EXISTS (SELECT 1 FROM student_work sw WHERE sw.task_id = t.id)))
            """, nativeQuery = true)
    boolean existsLiveReferenceByImageUrl(@Param("url") String url);

    /** Все URL картинок с живыми ссылками (элементы массива imageUrls живых заданий) — один запрос для cleanup. */
    @Query(value = """
            SELECT DISTINCT url
            FROM tasks t, jsonb_array_elements_text(t.context->'imageUrls') AS url
            WHERE t.deleted_at IS NULL
               OR EXISTS (SELECT 1 FROM student_work sw WHERE sw.task_id = t.id)
            """, nativeQuery = true)
    List<String> findLiveReferencedImageUrls();

    /**
     * Есть ли у ученика назначение (не удалённое) на задание с этой картинкой — доступ ученика
     * к загруженному файлу. Удалённое задание не исключаем: свои работы по нему ученик открывает и дальше.
     * Функция jsonb_exists вместо оператора `?` — Spring Data парсит `?` как позиционный параметр.
     */
    @Query(value = """
            SELECT EXISTS(
                SELECT 1 FROM tasks t
                JOIN student_work sw ON sw.task_id = t.id AND sw.deleted_at IS NULL
                WHERE jsonb_exists(t.context->'imageUrls', :url) AND sw.student_id = :studentId)
            """, nativeQuery = true)
    boolean existsStudentWorkByImageUrl(@Param("url") String url, @Param("studentId") Long studentId);
}
