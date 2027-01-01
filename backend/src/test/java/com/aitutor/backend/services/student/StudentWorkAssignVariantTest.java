package com.aitutor.backend.services.student;

import com.aitutor.backend.dto.student.AssignTasksRequest;
import com.aitutor.backend.dto.student.AssignmentResultResponse;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import com.aitutor.backend.services.task.TaskItemAnswers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Фича «вариант выполнения»: assign() пишет execution_variant из запроса,
 * а null (фронт не прислал поле) означает TRAINING — как и всем старым назначениям в миграции 022.
 */
@ExtendWith(MockitoExtension.class)
class StudentWorkAssignVariantTest {

    private static final Long TEACHER_ID = 1L;
    private static final Long STUDENT_ID = 7L;
    private static final Long TASK_ID = 11L;

    @Mock
    private StudentProfileRepository studentProfileRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private StudentWorkItemProgressRepository progressRepository;
    @Mock
    private TaskItemAnswers taskItemAnswers;

    private StudentWorkService service;

    @BeforeEach
    void setUp() {
        service = new StudentWorkService(studentWorkRepository, progressRepository,
                studentProfileRepository, userRepository, taskRepository, taskItemAnswers,
                new StudentAccessService(studentProfileRepository));
    }

    @Test
    void assign_variantFromRequest_isStoredOnEveryCreatedWork() {
        arrangeHappyPath();
        AssignTasksRequest request = new AssignTasksRequest(List.of(STUDENT_ID), List.of(TASK_ID), null,
                ExecutionVariant.TEST);

        AssignmentResultResponse result = service.assign(TEACHER_ID, request);

        assertThat(result.getCreatedCount()).isEqualTo(1);
        ArgumentCaptor<List<StudentWork>> captor = ArgumentCaptor.forClass(List.class);
        verify(studentWorkRepository).saveAll(captor.capture());
        assertThat(captor.getValue())
                .singleElement()
                .extracting(StudentWork::getExecutionVariant)
                .isEqualTo(ExecutionVariant.TEST);
    }

    @Test
    void assign_nullVariant_defaultsToTraining() {
        arrangeHappyPath();
        AssignTasksRequest request = new AssignTasksRequest(List.of(STUDENT_ID), List.of(TASK_ID), null, null);

        service.assign(TEACHER_ID, request);

        ArgumentCaptor<List<StudentWork>> captor = ArgumentCaptor.forClass(List.class);
        verify(studentWorkRepository).saveAll(captor.capture());
        assertThat(captor.getValue())
                .singleElement()
                .extracting(StudentWork::getExecutionVariant)
                .isEqualTo(ExecutionVariant.TRAINING);
    }

    private void arrangeHappyPath() {
        User student = new User();
        student.setId(STUDENT_ID);
        student.setRole(UserRole.STUDENT);

        StudentProfile profile = new StudentProfile();
        profile.setUser(student);
        when(studentProfileRepository.findByTeacherId(TEACHER_ID)).thenReturn(List.of(profile));
        when(userRepository.findActiveById(STUDENT_ID)).thenReturn(Optional.of(student));

        Task task = new Task();
        task.setId(TASK_ID);
        when(taskRepository.findAllById(List.of(TASK_ID))).thenReturn(List.of(task));
        when(studentWorkRepository.findActiveTaskIds(STUDENT_ID, List.of(TASK_ID))).thenReturn(java.util.Set.of());
    }
}
