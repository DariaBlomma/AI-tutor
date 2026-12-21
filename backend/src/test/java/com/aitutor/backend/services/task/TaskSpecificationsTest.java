package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Фильтр «ещё не выполнялось учеником» (TaskSpecifications#notPerformedByStudent):
 * без ученика — пустая заглушка, с учеником — NOT EXISTS по назначениям ученика.
 * Criteria API замокан: проверяем структуру условия, а не SQL.
 */
@ExtendWith(MockitoExtension.class)
class TaskSpecificationsTest {

    private static final Long STUDENT_ID = 7L;

    @Mock
    private CriteriaBuilder cb;
    @Mock
    private CriteriaQuery<Task> query;
    @Mock
    private Root<Task> root;
    @Mock
    private Subquery<Long> sub;
    @Mock
    private Root<StudentWork> work;
    @Mock
    private Path<Object> studentPath;
    @Mock
    private Path<Object> studentIdPath;
    @Mock
    private Path<Object> taskPath;
    @Mock
    private Path<Object> statusPath;
    @Mock
    private Expression<Long> literal;
    @Mock
    private Predicate conjunction;
    @Mock
    private Predicate eqStudent;
    @Mock
    private Predicate eqTask;
    @Mock
    private Predicate statusIn;
    @Mock
    private Predicate exists;
    @Mock
    private Predicate notExists;

    @Test
    void noStudent_filterIsNoOp() {
        when(cb.conjunction()).thenReturn(conjunction);

        Specification<Task> spec = TaskSpecifications.notPerformedByStudent(null);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(conjunction);
        verifyNoInteractions(query, root);
    }

    @Test
    void withStudent_hidesTasksAssignedOrCompletedByStudent() {
        when(query.subquery(Long.class)).thenReturn(sub);
        when(sub.from(StudentWork.class)).thenReturn(work);
        when(work.get("student")).thenReturn(studentPath);
        when(studentPath.get("id")).thenReturn(studentIdPath);
        when(work.get("task")).thenReturn(taskPath);
        when(work.get("status")).thenReturn(statusPath);
        when(cb.literal(1L)).thenReturn(literal);
        when(sub.select(literal)).thenReturn(sub);
        when(cb.equal(studentIdPath, STUDENT_ID)).thenReturn(eqStudent);
        when(cb.equal(taskPath, root)).thenReturn(eqTask);
        when(statusPath.in(List.of(
                TaskAssignmentStatus.ASSIGNED, TaskAssignmentStatus.IN_PROGRESS, TaskAssignmentStatus.COMPLETED)))
                .thenReturn(statusIn);
        when(cb.exists(sub)).thenReturn(exists);
        when(cb.not(exists)).thenReturn(notExists);

        Specification<Task> spec = TaskSpecifications.notPerformedByStudent(STUDENT_ID);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(notExists);
        verify(sub).where(eqStudent, eqTask, statusIn);
        verify(cb, never()).conjunction();
    }
}
