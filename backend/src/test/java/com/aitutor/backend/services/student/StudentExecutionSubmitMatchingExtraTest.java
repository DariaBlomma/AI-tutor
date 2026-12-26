package com.aitutor.backend.services.student;

import com.aitutor.backend.dto.student.StudentSubmitMatchingRequest;
import com.aitutor.backend.dto.student.StudentSubmitMatchingResponse;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.services.audio.WorkRecordingService;
import com.aitutor.backend.services.speaking.SpeakingReviewService;
import com.aitutor.backend.services.student.checking.ExactMatchChecker;
import com.aitutor.backend.services.task.TaskItemAnswers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Сдача matching с «лишним» утверждением: токен, чья цифра указывает на «лишнее» (без
 * эталона), больше не отбрасывается молча — буква сохраняется в прогресс для отчёта
 * (реальный ввод «6E» виден в разборе), но в проверку/попытки/подсказки не попадает.
 */
@ExtendWith(MockitoExtension.class)
class StudentExecutionSubmitMatchingExtraTest {

    private static final Long STUDENT_ID = 7L;
    private static final Long WORK_ID = 42L;

    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private StudentWorkItemProgressRepository progressRepository;
    @Mock
    private SpeakingReviewService speakingReviewService;
    @Mock
    private WorkRecordingService workRecordingService;

    private StudentExecutionService service;
    private Task task;

    @BeforeEach
    void setUp() {
        TaskItemAnswers taskItemAnswers = new TaskItemAnswers(JsonMapper.builder().build());
        service = new StudentExecutionService(studentWorkRepository, progressRepository,
                List.of(new ExactMatchChecker(taskItemAnswers)), taskItemAnswers,
                speakingReviewService, JsonMapper.builder().build(), workRecordingService);

        // 7 утверждений, №6 — «лишнее» (без эталона): ключ 1A 2B 3C 4D 5E 7E
        task = Task.builder()
                .id(1L)
                .name("Matching task")
                .mechanic(TaskMechanic.MATCHING)
                .build();
        List<TaskItem> items = List.of(
                pair(101L, 0, "A"),
                pair(102L, 1, "B"),
                pair(103L, 2, "C"),
                pair(104L, 3, "D"),
                pair(105L, 4, "E"),
                TaskItem.builder()
                        .id(106L)
                        .task(task)
                        .data("{\"text\":\"Extra statement\"}") // «лишнее»
                        .position(5)
                        .build(),
                pair(107L, 6, "E"));
        task.setItems(items);
    }

    @Test
    void submitMatching_tokenOnExtra_isSavedForReportNotChecked() {
        StudentWork work = StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(task)
                .status(TaskAssignmentStatus.IN_PROGRESS)
                .build();
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkAndItem(any(), any())).thenReturn(Optional.empty());
        when(progressRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        // Ученик промахнулся номером: 6E должен был быть 7E (№6 — «лишнее» утверждение)
        StudentSubmitMatchingResponse response = service.submitMatching(STUDENT_ID, WORK_ID,
                StudentSubmitMatchingRequest.builder().answer("1A 2B 3C 4D 5E 6E").build());

        // Провал честный: пара №7 без ответа
        assertThat(response.isCorrect()).isFalse();

        // Буква для «лишнего» №6 сохранена в прогресс для отчёта (без проверки)
        ArgumentCaptor<StudentWorkItemProgress> captor = ArgumentCaptor.forClass(StudentWorkItemProgress.class);
        verify(progressRepository, atLeastOnce()).save(captor.capture());
        StudentWorkItemProgress extraProgress = captor.getAllValues().stream()
                .filter(p -> p.getTaskItem().getId().equals(106L))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Прогресс для «лишнего» №6 не сохранён"));
        assertThat(extraProgress.getStudentAnswer()).isEqualTo("E");
        assertThat(extraProgress.getAnswerAttempts()).isZero(); // попытки не тратятся
    }

    private TaskItem pair(Long id, int position, String correctLetter) {
        return TaskItem.builder()
                .id(id)
                .task(task)
                .data("{\"text\":\"Statement " + id + "\",\"correctAnswer\":\"" + correctLetter + "\"}")
                .position(position)
                .build();
    }
}
