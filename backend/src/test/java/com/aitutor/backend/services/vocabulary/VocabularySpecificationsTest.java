package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Фильтры списка словарей (VocabularySpecifications): учитель видит общие словари и свои
 * индивидуальные, админ — всё; фильтры без значения — пустое условие.
 * Criteria API замокан: проверяем структуру условия, а не SQL.
 */
@ExtendWith(MockitoExtension.class)
class VocabularySpecificationsTest {

    private static final Long TEACHER_ID = 10L;
    private static final Long COURSE_ID = 5L;
    private static final Long STUDENT_ID = 20L;

    @Mock
    private CriteriaBuilder cb;
    @Mock
    private CriteriaQuery<Vocabulary> query;
    @Mock
    private Root<Vocabulary> root;
    @Mock
    private Join<Object, Object> students;
    @Mock
    private Path<Object> scopePath;
    @Mock
    private Path<Object> modePath;
    @Mock
    private Path<Object> createdByPath;
    @Mock
    private Path<Object> createdByIdPath;
    @Mock
    private Path<Object> coursePath;
    @Mock
    private Path<Object> courseIdPath;
    @Mock
    private Path<Object> studentIdPath;
    @Mock
    private Path<Object> deletedAtPath;
    @Mock
    private Predicate conjunction;
    @Mock
    private Predicate eqShared;
    @Mock
    private Predicate eqOwn;
    @Mock
    private Predicate orPredicate;

    @Test
    void visibleTo_teacher_sharedOfAnyoneOrOwnIndividual() {
        when(root.get("scope")).thenReturn(scopePath);
        when(root.get("createdBy")).thenReturn(createdByPath);
        when(createdByPath.get("id")).thenReturn(createdByIdPath);
        when(cb.equal(scopePath, VocabularyScope.SHARED)).thenReturn(eqShared);
        when(cb.equal(createdByIdPath, TEACHER_ID)).thenReturn(eqOwn);
        when(cb.or(eqShared, eqOwn)).thenReturn(orPredicate);

        Specification<Vocabulary> spec = VocabularySpecifications.visibleTo(TEACHER_ID, false);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(orPredicate);
        verify(cb, never()).conjunction();
    }

    @Test
    void visibleTo_admin_noRestriction() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Vocabulary> spec = VocabularySpecifications.visibleTo(TEACHER_ID, true);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verifyNoInteractions(root);
    }

    @Test
    void hasScope_withScope_equalsScope() {
        when(root.get("scope")).thenReturn(scopePath);
        when(cb.equal(scopePath, VocabularyScope.INDIVIDUAL)).thenReturn(eqShared);

        Specification<Vocabulary> spec = VocabularySpecifications.hasScope(VocabularyScope.INDIVIDUAL);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(eqShared);
        verify(cb, never()).conjunction();
    }

    @Test
    void hasScope_withoutScope_isNoOp() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Vocabulary> spec = VocabularySpecifications.hasScope(null);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verifyNoInteractions(root);
    }

    @Test
    void hasMode_withMode_equalsMode() {
        when(root.get("mode")).thenReturn(modePath);
        when(cb.equal(modePath, VocabularyMode.NEW_WORDS)).thenReturn(eqShared);

        Specification<Vocabulary> spec = VocabularySpecifications.hasMode(VocabularyMode.NEW_WORDS);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(eqShared);
        verify(cb, never()).conjunction();
    }

    @Test
    void hasMode_withoutMode_isNoOp() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Vocabulary> spec = VocabularySpecifications.hasMode(null);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verifyNoInteractions(root);
    }

    @Test
    void inCourse_withCourse_equalsCourseId() {
        when(root.get("course")).thenReturn(coursePath);
        when(coursePath.get("id")).thenReturn(courseIdPath);
        when(cb.equal(courseIdPath, COURSE_ID)).thenReturn(eqOwn);

        Specification<Vocabulary> spec = VocabularySpecifications.inCourse(COURSE_ID);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(eqOwn);
        verify(cb, never()).conjunction();
    }

    @Test
    void inCourse_withoutCourse_isNoOp() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Vocabulary> spec = VocabularySpecifications.inCourse(null);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verifyNoInteractions(root);
    }

    @Test
    void assignedToStudent_withStudent_joinsAssignments() {
        when(root.join("students")).thenReturn(students);
        when(students.get("id")).thenReturn(studentIdPath);
        when(cb.equal(studentIdPath, STUDENT_ID)).thenReturn(eqOwn);

        Specification<Vocabulary> spec = VocabularySpecifications.assignedToStudent(STUDENT_ID);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(eqOwn);
        verify(cb, never()).conjunction();
    }

    @Test
    void assignedToStudent_withoutStudent_isNoOp() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Vocabulary> spec = VocabularySpecifications.assignedToStudent(null);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verifyNoInteractions(root);
    }

    @Test
    void notDeleted_filtersByDeletedAt() {
        when(root.get("deletedAt")).thenReturn(deletedAtPath);
        when(cb.isNull(deletedAtPath)).thenReturn(orPredicate);

        Specification<Vocabulary> spec = VocabularySpecifications.notDeleted();

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(orPredicate);
    }

    @Test
    void fetchCourseAndLesson_fetchesCourseAndNullableLesson() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Vocabulary> spec = VocabularySpecifications.fetchCourseAndLesson();

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verify(root).fetch("course", JoinType.INNER);
        verify(root).fetch("lesson", JoinType.LEFT);
    }
}
