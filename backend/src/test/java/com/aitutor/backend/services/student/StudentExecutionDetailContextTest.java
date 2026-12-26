package com.aitutor.backend.services.student;

import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.ExecutionVariant;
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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * Что из контекста задания ученик видит на экране выполнения: расшифровка записи диктора
 * (tasks.context.transcript) не отдаётся ни в тренировке, ни в контрольной — задание
 * выполняется на слух, а текст расшифровки приходит только в отчёте.
 */
@ExtendWith(MockitoExtension.class)
class StudentExecutionDetailContextTest {

    private static final Long STUDENT_ID = 7L;
    private static final Long WORK_ID = 42L;

    private static final String INTERVIEW_CONTEXT = "{\"type\":\"AUDIO\",\"url\":\"/audio/files/abc\","
            + "\"title\":\"Interview\","
            + "\"transcript\":\"<p>Interviewer: Hello everybody! What is your name?</p>\"}";

    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private StudentWorkItemProgressRepository progressRepository;
    @Mock
    private SpeakingReviewService speakingReviewService;
    @Mock
    private WorkRecordingService workRecordingService;

    private ObjectMapper json;
    private StudentExecutionService service;

    @BeforeEach
    void setUp() {
        json = JsonMapper.builder().build();
        service = new StudentExecutionService(studentWorkRepository, progressRepository,
                List.of(), new TaskItemAnswers(json), speakingReviewService, json, workRecordingService);
    }

    @ParameterizedTest
    @EnumSource(ExecutionVariant.class)
    void getDetail_neverSendsTheTranscript(ExecutionVariant variant) {
        givenOwnedWork(work(TaskAssignmentStatus.IN_PROGRESS, variant, INTERVIEW_CONTEXT));

        String context = service.getDetail(STUDENT_ID, WORK_ID).getContext();

        assertThat(context).doesNotContain("Hello everybody");
        var parsed = json.readTree(context);
        assertThat(parsed.has("transcript")).isFalse();
        // Остальной материал задания — на месте.
        assertThat(parsed.path("type").asText()).isEqualTo("AUDIO");
        assertThat(parsed.path("url").asText()).isEqualTo("/audio/files/abc");
        assertThat(parsed.path("title").asText()).isEqualTo("Interview");
    }

    @Test
    void getDetail_keepsTheRestOfTheContext() {
        String context = "{\"type\":\"TEXT\",\"text\":\"Once upon a time\",\"wordBank\":[\"apple\",\"pear\"]}";
        givenOwnedWork(work(TaskAssignmentStatus.IN_PROGRESS, ExecutionVariant.TRAINING, context));

        String sent = service.getDetail(STUDENT_ID, WORK_ID).getContext();

        assertThat(json.readTree(sent)).isEqualTo(json.readTree(context));
    }

    @ParameterizedTest
    @ValueSource(strings = {"[]", "{\"transcript\":"})
    void getDetail_hidesContextItCannotStrip(String context) {
        givenOwnedWork(work(TaskAssignmentStatus.IN_PROGRESS, ExecutionVariant.TEST, context));

        assertThat(service.getDetail(STUDENT_ID, WORK_ID).getContext()).isNull();
    }

    @Test
    void getWorkReport_keepsTheTranscript() {
        StudentWork work = work(TaskAssignmentStatus.COMPLETED, ExecutionVariant.TEST, INTERVIEW_CONTEXT);
        givenOwnedWork(work);
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());
        when(speakingReviewService.findReview(WORK_ID)).thenReturn(Optional.empty());
        when(workRecordingService.viewOf(work)).thenReturn(WorkRecordingService.WorkRecordingView.NONE);

        String context = service.getWorkReport(STUDENT_ID, WORK_ID).getContext();

        // Расшифровка — в отчёте: он единственное место, где ученик видит её текстом.
        assertThat(json.readTree(context).path("transcript").asText()).contains("Hello everybody");
    }

    private void givenOwnedWork(StudentWork work) {
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
    }

    private StudentWork work(TaskAssignmentStatus status, ExecutionVariant variant, String context) {
        Task task = Task.builder()
                .id(1L)
                .name("Interview")
                .mechanic(TaskMechanic.SPEAKING_INTERVIEW)
                .context(context)
                .items(List.of())
                .build();
        return StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(task)
                .status(status)
                .executionVariant(variant)
                .build();
    }
}
