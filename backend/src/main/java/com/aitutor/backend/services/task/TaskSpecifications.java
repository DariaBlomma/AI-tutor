package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.CourseTask;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.enums.TaskSource;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

/**
 * Фильтры банка заданий. Всегда добавляют условие soft-delete (deleted_at IS NULL).
 */
public final class TaskSpecifications {

    /** Статусы, в которых задание считается выполнявшимся учеником (см. notPerformedByStudent). */
    private static final List<TaskAssignmentStatus> PERFORMED_STATUSES = List.of(
            TaskAssignmentStatus.ASSIGNED, TaskAssignmentStatus.IN_PROGRESS, TaskAssignmentStatus.COMPLETED);

    private TaskSpecifications() {
    }

    /** Только неудалённые задания. */
    public static Specification<Task> notDeleted() {
        return (root, query, cb) -> cb.isNull(root.get("deletedAt"));
    }

    /**
     * Фильтр по типу задания + смешанности.
     * Тип выбран: задание подходит, если этот тип среди его типов; при includeMixed=false
     * дополнительно требуется «чистота» задания — ровно один тип (считаем по составу taskTypes,
     * а не по денормализованному флагу is_mixed, который могут забыть пересчитать).
     * Тип не выбран: includeMixed=false скрывает смешанные (2+ типов) задания,
     * includeMixed=true — без ограничений.
     */
    public static Specification<Task> byTaskType(Long taskTypeId, boolean includeMixed) {
        return (root, query, cb) -> {
            Predicate typeMatches = cb.conjunction();
            if (taskTypeId != null) {
                Join<Object, Object> types = root.join("taskTypes");
                typeMatches = cb.equal(types.get("id"), taskTypeId);
            }
            if (includeMixed) {
                return typeMatches;
            }
            Subquery<Long> countSub = query.subquery(Long.class);
            Root<Task> t2 = countSub.from(Task.class);
            countSub.select(cb.count(t2.join("taskTypes")))
                    .where(cb.equal(t2.get("id"), root.get("id")));
            return cb.and(typeMatches, cb.lessThanOrEqualTo(countSub, 1L));
        };
    }

    /**
     * Фильтр по механике задания (enum TaskMechanic: WORD_FORMATION / GAP_FILL / TFNS / MATCHING).
     * Ранее фильтр был по ItemType на уровне TaskItem, теперь - на уровне Task.
     */
    public static Specification<Task> byMechanic(TaskMechanic mechanic) {
        return (root, query, cb) -> {
            if (mechanic == null) {
                return cb.conjunction();
            }
            return cb.equal(root.get("mechanic"), mechanic);
        };
    }

    /**
     * Фильтр по уровням CEFR (enum CefrLevel: A1..C1): строгое совпадение.
     * Если уровни выбраны — задача должна иметь ровно этот набор уровней (ни больше, ни меньше).
     * Если уровни не выбраны — фильтр не применяется.
     */
    public static Specification<Task> byLevels(java.util.List<com.aitutor.backend.enums.CefrLevel> levels) {
        return (root, query, cb) -> {
            if (levels == null || levels.isEmpty()) {
                return cb.conjunction();
            }
            // Строгое совпадение: количество уровней = размеру списка И каждый выбранный уровень присутствует.
            java.util.List<Predicate> predicates = new java.util.ArrayList<>();
            // Каждый выбранный уровень должен быть в задаче
            for (com.aitutor.backend.enums.CefrLevel level : levels) {
                predicates.add(cb.isMember(level, root.get("levels")));
            }
            // Количество уровней в задаче должно совпадать с количеством выбранных
            predicates.add(cb.equal(cb.size(root.get("levels")), levels.size()));
            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * Фильтр по типу экзамена (enum ExamType: OGE / EGE). Задания без экзамена при фильтре не попадают.
     */
    public static Specification<Task> byExamType(com.aitutor.backend.enums.ExamType examType) {
        return (root, query, cb) -> examType == null
                ? cb.conjunction()
                : cb.equal(root.get("examType"), examType);
    }

    /**
     * Фильтр по конкретной экзамен-механике (id exam_mechanics). Точный фильтр банка:
     * несколько экзамен-механик могут мапиться на один tasks.mechanic, и по нему они неотличимы.
     * Обычные задания (exam_mechanic_id IS NULL) при фильтре не попадают.
     */
    public static Specification<Task> byExamMechanicId(Long examMechanicId) {
        return (root, query, cb) -> {
            if (examMechanicId == null) {
                return cb.conjunction();
            }
            Join<Object, Object> mechanic = root.join("examMechanic");
            return cb.equal(mechanic.get("id"), examMechanicId);
        };
    }

    /**
     * Фильтр по курсам (мультиселект на странице банка заданий): оставляем задания,
     * которые входят хотя бы в один из выбранных активных (не удалённых) курсов.
     * EXISTS + correlated join вместо count-подзапроса — без дублей строк на пагинации.
     */
    public static Specification<Task> byCourses(List<Long> courseIds) {
        return (root, query, cb) -> {
            if (courseIds == null || courseIds.isEmpty()) {
                return cb.conjunction();
            }
            Subquery<Long> sub = query.subquery(Long.class);
            Root<CourseTask> ct = sub.from(CourseTask.class);
            Join<CourseTask, Course> course = ct.join("course");
            sub.select(cb.literal(1L))
                    .where(cb.and(
                            cb.equal(ct.get("task"), root),
                            course.get("id").in(courseIds),
                            cb.isNull(course.get("deletedAt"))
                    ));
            return cb.exists(sub);
        };
    }

    /**
     * Фильтр «ещё не выполнялось учеником» (банк заданий): скрываем задания, у которых есть
     * назначение этому ученику в статусах ASSIGNED / IN_PROGRESS / COMPLETED.
     * EXPIRED / CANCELLED выполнением не считаются — такое задание можно назначить повторно.
     * deletedAt не фильтруем — как TaskService#isSolved: удалённое назначение не отменяет того,
     * что ученик уже решал задание.
     * Коррелированный NOT EXISTS без дублей строк (пагинация/подсчёт не ломаются).
     * studentId == null — фильтр не применяется.
     */
    public static Specification<Task> notPerformedByStudent(Long studentId) {
        return (root, query, cb) -> {
            if (studentId == null) {
                return cb.conjunction();
            }
            Subquery<Long> sub = query.subquery(Long.class);
            Root<StudentWork> sw = sub.from(StudentWork.class);
            sub.select(cb.literal(1L))
                    .where(
                            cb.equal(sw.get("student").get("id"), studentId),
                            cb.equal(sw.get("task"), root),
                            sw.get("status").in(PERFORMED_STATUSES)
                    );
            return cb.not(cb.exists(sub));
        };
    }

    /**
     * Скрыть из банка задания, привязанные к АРХИВНОЙ экзамен-механике.
     * Обычные задания (exam_mechanic_id IS NULL) остаются. Статус механики читается динамически
     * (join на exam_mechanics), снимок на задании не дублируется — единый источник истины.
     * Коррелированный NOT EXISTS без дублей строк (пагинация/подсчёт не ломаются).
     */
    public static Specification<Task> excludingArchivedMechanics() {
        return (root, query, cb) -> {
            Subquery<Long> sub = query.subquery(Long.class);
            Root<Task> t2 = sub.from(Task.class);
            Join<Task, ExamMechanic> mechanic = t2.join("examMechanic");
            sub.select(cb.literal(1L)).where(
                    cb.equal(t2.get("id"), root.get("id")),
                    cb.equal(mechanic.get("status"), ExamMechanicStatus.ARCHIVED)
            );
            return cb.not(cb.exists(sub));
        };
    }

    /**
     * Фильтр по источнику задания (миграция 044): точное совпадение со значением tasks.source —
     * код фиксированного варианта (FIPI / RESHU_EGE / OUR_SITE) или имя «своего» варианта.
     * Значение "CUSTOM" — группировка «свой вариант»: все задания, source которых не один
     * из фиксированных кодов. blank/null — фильтр не применяется.
     */
    public static Specification<Task> bySource(String source) {
        return (root, query, cb) -> {
            if (source == null || source.isBlank()) {
                return cb.conjunction();
            }
            String value = source.trim();
            if ("CUSTOM".equals(value)) {
                return cb.not(root.get("source").in(
                        java.util.Arrays.stream(TaskSource.values()).map(Enum::name).toList()));
            }
            return cb.equal(root.get("source"), value);
        };
    }

    /** Поиск по названию или публичному id (TSK-1), регистронезависимо. */
    public static Specification<Task> byNameOrPublicId(String search) {
        return (root, query, cb) -> {
            if (search == null || search.isBlank()) {
                return cb.conjunction();
            }
            String like = "%" + search.trim().toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("publicId")), like)
            );
        };
    }
}
