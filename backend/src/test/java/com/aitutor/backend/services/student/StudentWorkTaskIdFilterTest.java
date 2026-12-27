package com.aitutor.backend.services.student;

import com.aitutor.backend.entities.StudentWork;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Root;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Фильтр «задания урока» в списке работ ученика (GET /student/work?taskIds=…):
 * непустой список — условие task.id in (ids); null/пустой — условие не добавляется;
 * список обрезается до MAX_PAGE_SIZE id.
 */
@ExtendWith(MockitoExtension.class)
class StudentWorkTaskIdFilterTest {

    @Mock
    private Root<StudentWork> root;
    @Mock
    private Path<Object> taskPath;
    @Mock
    private Path<Object> idPath;
    @Mock
    private CriteriaBuilder.In<Object> inPredicate;

    @Test
    void taskIdsIn_addsInConditionOverTaskIdPath() {
        when(root.get("task")).thenReturn(taskPath);
        when(taskPath.get("id")).thenReturn(idPath);
        when(idPath.in(List.of(2L, 4L, 5L))).thenReturn(inPredicate);

        var spec = StudentWorkService.taskIdsIn(List.of(2L, 4L, 5L));

        assertThat(spec).isNotNull();
        spec.toPredicate(root, mock(CriteriaQuery.class), mock(CriteriaBuilder.class));
        verify(idPath).in(List.of(2L, 4L, 5L));
    }

    @Test
    void taskIdsIn_emptyOrNullList_returnsNullWithoutCondition() {
        assertThat(StudentWorkService.taskIdsIn(List.of())).isNull();
        assertThat(StudentWorkService.taskIdsIn(null)).isNull();
        verifyNoInteractions(root, taskPath, idPath);
    }

    @Test
    void taskIdsIn_moreThanMaxPageIds_capsAtMaxPageSize() {
        List<Long> manyIds = LongStream.rangeClosed(1, 101).boxed().toList();
        when(root.get("task")).thenReturn(taskPath);
        when(taskPath.get("id")).thenReturn(idPath);
        when(idPath.in(anyList())).thenReturn(inPredicate);

        var spec = StudentWorkService.taskIdsIn(manyIds);

        assertThat(spec).isNotNull();
        spec.toPredicate(root, mock(CriteriaQuery.class), mock(CriteriaBuilder.class));
        verify(idPath).in(argThat((List<Long> ids) -> ids != null && ids.size() == 100));
    }
}
