package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskSummaryResponse;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Фильтр «ещё не выполнялось учеником» в списке банка (TaskService#getAllPaged):
 * банк общий, поэтому фильтр работает только по ученикам текущего учителя.
 */
@ExtendWith(MockitoExtension.class)
class TaskServiceStudentFilterTest {

    private static final Long TEACHER_ID = 1L;
    private static final Long OWN_STUDENT_ID = 7L;
    private static final Long FOREIGN_STUDENT_ID = 8L;

    @Mock
    private TaskRepository taskRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;
    // Проверку владения учеником сервис делегирует общему StudentAccessService — мокаем его.
    @Mock
    private StudentAccessService studentAccessService;
    // Остальные зависимости сервиса этому сценарию не нужны — в конструктор уходят null.
    @InjectMocks
    private TaskService service;

    @Test
    void foreignStudent_forbiddenWithoutQuery() {
        doThrow(new AccessDeniedException("Ученик не привязан к этому учителю"))
                .when(studentAccessService).assertTeacherOwnsStudent(TEACHER_ID, FOREIGN_STUDENT_ID);

        assertThatThrownBy(() -> getAllPaged(FOREIGN_STUDENT_ID))
                .isInstanceOf(AccessDeniedException.class);

        verifyNoInteractions(taskRepository);
    }

    @Test
    void ownStudent_queriesTasksPage() {
        when(taskRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(Page.empty());

        Page<TaskSummaryResponse> page = getAllPaged(OWN_STUDENT_ID);

        assertThat(page).isEmpty();
        verify(taskRepository).findAll(any(Specification.class), any(Pageable.class));
    }

    @Test
    void noStudent_noOwnershipCheck() {
        when(taskRepository.findAll(any(Specification.class), any(Pageable.class))).thenReturn(Page.empty());

        getAllPaged(null);

        verifyNoInteractions(studentProfileRepository);
    }

    private Page<TaskSummaryResponse> getAllPaged(Long excludePerformedByStudentId) {
        return service.getAllPaged(null, false, null, null, null, null, null,
                null, excludePerformedByStudentId, null, 0, 10, TEACHER_ID);
    }

    private static StudentProfile profile(Long userId) {
        return StudentProfile.builder()
                .user(User.builder().id(userId).build())
                .build();
    }
}
