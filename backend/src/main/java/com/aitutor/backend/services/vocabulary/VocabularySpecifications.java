package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

/**
 * Фильтры списка словарей. Каждый фильтр при отсутствии значения — пустое условие
 * (conjunction), поэтому цепочки .and(...) безопасны. Всегда добавляют soft-delete.
 * Specification вместо JPQL: nullable enum-параметры в PostgreSQL так надежнее
 * (см. StudentWorkService#getMyWorkPage).
 */
public final class VocabularySpecifications {

    /** Порядок списков словарей (учителя и ученика): новые внизу — по дате создания, id — детерминированный второй ключ. */
    public static final Sort LIST_ORDER = Sort.by(Sort.Direction.ASC, "createdAt", "id");

    private VocabularySpecifications() {
    }

    /** Только неудалённые словари. */
    public static Specification<Vocabulary> notDeleted() {
        return (root, query, cb) -> cb.isNull(root.get("deletedAt"));
    }

    /**
     * Что видит запрашивающий: общие словары — любых авторов, индивидуальные — только свои.
     * includeAll (админ) снимает ограничение авторства.
     */
    public static Specification<Vocabulary> visibleTo(Long teacherId, boolean includeAll) {
        return (root, query, cb) -> {
            if (includeAll) {
                return cb.conjunction();
            }
            return cb.or(
                    cb.equal(root.get("scope"), VocabularyScope.SHARED),
                    cb.equal(root.get("createdBy").get("id"), teacherId));
        };
    }

    /** По охвату (общие / индивидуальные); null — любые. */
    public static Specification<Vocabulary> hasScope(VocabularyScope scope) {
        return (root, query, cb) -> scope == null
                ? cb.conjunction()
                : cb.equal(root.get("scope"), scope);
    }

    /** По виду (новые слова / произношение); null — любые. */
    public static Specification<Vocabulary> hasMode(VocabularyMode mode) {
        return (root, query, cb) -> mode == null
                ? cb.conjunction()
                : cb.equal(root.get("mode"), mode);
    }

    /** По курсу; null — любой курс. */
    public static Specification<Vocabulary> inCourse(Long courseId) {
        return (root, query, cb) -> courseId == null
                ? cb.conjunction()
                : cb.equal(root.get("course").get("id"), courseId);
    }

    /** Словари, назначенные ученику; null — любые. Join без дублей: у одного словаря одна строка назначения на ученика. */
    public static Specification<Vocabulary> assignedToStudent(Long studentId) {
        return (root, query, cb) -> {
            if (studentId == null) {
                return cb.conjunction();
            }
            Join<Object, Object> students = root.join("students");
            return cb.equal(students.get("id"), studentId);
        };
    }

    /** Только словари конкретного автора (массовое удаление: учитель удаляет свои индивидуальные). */
    public static Specification<Vocabulary> createdBy(Long userId) {
        return (root, query, cb) -> cb.equal(root.get("createdBy").get("id"), userId);
    }

    /** Курс и урок подгружаются вместе со списком — их имена нужны в каждой строке. */
    public static Specification<Vocabulary> fetchCourseAndLesson() {
        return (root, query, cb) -> {
            root.fetch("course", JoinType.INNER);
            root.fetch("lesson", JoinType.LEFT);
            return cb.conjunction();
        };
    }
}
