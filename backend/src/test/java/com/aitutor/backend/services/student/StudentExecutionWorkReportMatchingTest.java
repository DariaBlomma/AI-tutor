package com.aitutor.backend.services.student;

import com.aitutor.backend.dto.report.WorkItemAnswerDto;
import com.aitutor.backend.dto.report.WorkReportDetailDto;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.ItemProgressStatus;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.services.audio.WorkRecordingService;
import com.aitutor.backend.services.speaking.SpeakingReviewService;
import com.aitutor.backend.services.task.TaskItemAnswers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * Отчёт ученика по matching: полная нумерация утверждений 1..N («лишнее» на месте со своим
 * номером и бейджем на фронте — correctAnswer = null), ответы и эталоны пар в формате
 * «цифра+буква» («2A»/«2B»), ошибки считаются по парам. Паритет с учительским отчётом
 * (TeacherReportService) — единая точка правды TaskItemAnswers.
 */
@ExtendWith(MockitoExtension.class)
class StudentExecutionWorkReportMatchingTest {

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
        service = new StudentExecutionService(studentWorkRepository, progressRepository,
                List.of(), new TaskItemAnswers(JsonMapper.builder().build()),
                speakingReviewService, JsonMapper.builder().build(), workRecordingService);

        // 7 утверждений, №6 — «лишнее» (без эталона), №7 — пара с эталоном E.
        task = Task.builder()
                .id(1L)
                .name("Matching task")
                .mechanic(TaskMechanic.MATCHING)
                .build();
        List<TaskItem> items = List.of(
                pair(101L, 0, "St 1", "A"),
                pair(102L, 1, "St 2", "B"),
                pair(103L, 2, "St 3", "C"),
                pair(104L, 3, "St 4", "D"),
                pair(105L, 4, "St 5", "E"),
                TaskItem.builder()
                        .id(106L)
                        .task(task)
                        .data("{\"text\":\"Extra statement\"}") // «лишнее»: без correctAnswer
                        .position(5)
                        .build(),
                pair(107L, 6, "St 7", "E"));
        task.setItems(items);
    }

    @Test
    void getWorkReport_matching_formatsPairsAndShowsExtras() {
        StudentWork work = work();
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of(
                progress(1L, item(107L), null),   // №7 не отвечена
                progress(2L, item(101L), "A"),    // №1 верно
                progress(3L, item(102L), "A"),    // №2 неверно (правильный B)
                progress(4L, item(103L), "c"),    // №3 верно (регистр не важен)
                progress(5L, item(104L), "D"),    // №4 верно
                progress(6L, item(105L), "E"),    // №5 верно
                progress(7L, item(106L), "E")     // «лишнее»: сохранённая буква «6E»
        ));
        when(workRecordingService.viewOf(work)).thenReturn(WorkRecordingService.WorkRecordingView.NONE);

        WorkReportDetailDto report = service.getWorkReport(STUDENT_ID, WORK_ID);

        // Полная нумерация: все 7 утверждений, «лишнее» №6 на своём месте
        assertThat(report.getItems()).hasSize(7);
        assertThat(report.getItems())
                .extracting(WorkItemAnswerDto::getTaskItemId)
                .containsExactly(101L, 102L, 103L, 104L, 105L, 106L, 107L);

        // Пара: ответы в формате «цифра+буква», вердикт по буквам
        WorkItemAnswerDto first = report.getItems().get(0);
        assertThat(first.getStudentAnswer()).isEqualTo("1A");
        assertThat(first.getCorrectAnswer()).isEqualTo("1A");
        assertThat(first.isCorrect()).isTrue();

        WorkItemAnswerDto wrong = report.getItems().get(1);
        assertThat(wrong.getStudentAnswer()).isEqualTo("2A");
        assertThat(wrong.getCorrectAnswer()).isEqualTo("2B");
        assertThat(wrong.isCorrect()).isFalse();

        WorkItemAnswerDto caseInsensitive = report.getItems().get(2);
        assertThat(caseInsensitive.getStudentAnswer()).isEqualTo("3C"); // "c" -> «3C»
        assertThat(caseInsensitive.isCorrect()).isTrue();

        // «Лишнее» №6: реальный ввод ученика виден («6E»), эталона нет, ошибкой не считается
        WorkItemAnswerDto extra = report.getItems().get(5);
        assertThat(extra.getTaskItemId()).isEqualTo(106L);
        assertThat(extra.getStudentAnswer()).isEqualTo("6E");
        assertThat(extra.getCorrectAnswer()).isNull();
        assertThat(extra.isCorrect()).isTrue();

        // Неотвеченная пара №7: пустой ответ, эталон с цифрой
        WorkItemAnswerDto unanswered = report.getItems().get(6);
        assertThat(unanswered.getStudentAnswer()).isNull();
        assertThat(unanswered.getCorrectAnswer()).isEqualTo("7E");
        assertThat(unanswered.isCorrect()).isFalse();

        // Ошибки считаются по парам: №2 и №7 («лишнее» не в счёте)
        assertThat(report.getErrorsCount()).isEqualTo(2);
        // Сводка ReportSummary считает позиции по correctAnswer — тоже без «лишнего»
        assertThat(report.getItems().stream().filter(i -> i.getCorrectAnswer() != null)).hasSize(6);
    }

    @Test
    void getWorkReport_matching_extraWithoutProgressRow_isShown() {
        // Старая сдача до фикса: у «лишнего» нет строки прогресса, но в разборе он есть.
        StudentWork work = work();
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of(
                progress(2L, item(101L), "A"),
                progress(3L, item(102L), "B"),
                progress(4L, item(103L), "C"),
                progress(5L, item(104L), "D"),
                progress(6L, item(105L), "E"),
                progress(1L, item(107L), "E")
        ));
        when(workRecordingService.viewOf(work)).thenReturn(WorkRecordingService.WorkRecordingView.NONE);

        WorkReportDetailDto report = service.getWorkReport(STUDENT_ID, WORK_ID);

        assertThat(report.getItems()).hasSize(7);
        WorkItemAnswerDto extra = report.getItems().get(5);
        assertThat(extra.getTaskItemId()).isEqualTo(106L);
        assertThat(extra.getStudentAnswer()).isNull(); // ввод не сохранился — честное «—»
        assertThat(extra.getCorrectAnswer()).isNull();
        assertThat(extra.isCorrect()).isTrue();
        assertThat(report.getErrorsCount()).isZero();
    }

    private StudentWork work() {
        return StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(task)
                .status(TaskAssignmentStatus.COMPLETED)
                .build();
    }

    private TaskItem item(Long id) {
        return task.getItems().stream()
                .filter(i -> i.getId().equals(id))
                .findFirst()
                .orElseThrow();
    }

    private TaskItem pair(Long id, int position, String text, String correctLetter) {
        return TaskItem.builder()
                .id(id)
                .task(task)
                .data("{\"text\":\"" + text + "\",\"correctAnswer\":\"" + correctLetter + "\"}")
                .position(position)
                .build();
    }

    private StudentWorkItemProgress progress(Long id, TaskItem item, String studentAnswer) {
        return StudentWorkItemProgress.builder()
                .id(id)
                .taskItem(item)
                .status(studentAnswer == null ? ItemProgressStatus.IN_PROGRESS : ItemProgressStatus.SOLVED)
                .studentAnswer(studentAnswer)
                .answerAttempts(1)
                .build();
    }
}
