package com.aitutor.backend.services.student;

import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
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
import org.springframework.mock.web.MockMultipartFile;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.ArgumentMatchers.same;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Сдача устной работы на проверку: ASSIGNED/IN_PROGRESS → PENDING_REVIEW; только механики
 * ручной проверки; повторная сдача и терминальные статусы — 409. Обычное «Завершить» устной
 * работе закрыто (работа завершается проверкой учителя). Запись устного ответа принимается
 * только у механик с устным ответом и передаётся в WorkRecordingService вместе со сдачей.
 */
@ExtendWith(MockitoExtension.class)
class StudentExecutionSubmitForReviewTest {

    private static final Long STUDENT_ID = 7L;
    private static final Long WORK_ID = 42L;

    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private StudentWorkItemProgressRepository progressRepository;
    @Mock
    private TaskItemAnswers taskItemAnswers;
    @Mock
    private SpeakingReviewService speakingReviewService;
    @Mock
    private WorkRecordingService workRecordingService;

    private StudentExecutionService service;

    @BeforeEach
    void setUp() {
        service = new StudentExecutionService(studentWorkRepository, progressRepository,
                List.of(), taskItemAnswers, speakingReviewService, JsonMapper.builder().build(),
                workRecordingService);
    }

    @Test
    void submitForReview_speakingInProgress_transitionsToPendingReview() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.IN_PROGRESS);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());

        var detail = service.submitForReview(STUDENT_ID, WORK_ID);

        assertThat(detail.getStatus()).isEqualTo(TaskAssignmentStatus.PENDING_REVIEW);
        verify(studentWorkRepository).save(work);
    }

    @Test
    void submitForReview_speakingAssigned_alsoTransitions() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.ASSIGNED);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());

        var detail = service.submitForReview(STUDENT_ID, WORK_ID);

        assertThat(detail.getStatus()).isEqualTo(TaskAssignmentStatus.PENDING_REVIEW);
    }

    @Test
    void submitForReview_notSpeaking_isRejected() {
        Task task = Task.builder().mechanic(TaskMechanic.GAP_FILL).items(List.of()).build();
        StudentWork work = StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(task)
                .status(TaskAssignmentStatus.IN_PROGRESS)
                .build();
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));

        assertThatThrownBy(() -> service.submitForReview(STUDENT_ID, WORK_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("устное задание");
        verify(studentWorkRepository, never()).save(any());
    }

    @Test
    void submitForReview_alreadySubmitted_isRejected() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));

        assertThatThrownBy(() -> service.submitForReview(STUDENT_ID, WORK_ID))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("PENDING_REVIEW");
        verifyNoInteractions(progressRepository);
    }

    @Test
    void submitForReview_expired_isRejected() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.EXPIRED);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));

        assertThatThrownBy(() -> service.submitForReview(STUDENT_ID, WORK_ID))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("EXPIRED");
    }

    @Test
    void complete_speakingWork_isRejected() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.IN_PROGRESS);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));

        assertThatThrownBy(() -> service.complete(STUDENT_ID, WORK_ID))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("проверкой учителя");
    }

    // ---------- сдача с записью ответа ----------

    @Test
    void submitForReview_withRecording_attachesRecordingAndTransitions() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.IN_PROGRESS);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());
        MockMultipartFile recording = recording();

        var detail = service.submitForReview(STUDENT_ID, WORK_ID, recording, 95);

        assertThat(detail.getStatus()).isEqualTo(TaskAssignmentStatus.PENDING_REVIEW);
        verify(workRecordingService).attachRecording(work, recording, 95, STUDENT_ID);
        verify(studentWorkRepository).save(work);
    }

    @Test
    void submitForReview_withoutRecording_leavesRecordingUntouched() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.IN_PROGRESS);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());

        service.submitForReview(STUDENT_ID, WORK_ID);

        verifyNoInteractions(workRecordingService);
        assertThat(work.getStatus()).isEqualTo(TaskAssignmentStatus.PENDING_REVIEW);
    }

    @Test
    void submitForReview_recordingForNonRecordedMechanic_isRejected() {
        Task task = Task.builder().mechanic(TaskMechanic.PERSONAL_LETTER).items(List.of()).build();
        StudentWork work = StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(task)
                .status(TaskAssignmentStatus.IN_PROGRESS)
                .build();
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));

        assertThatThrownBy(() -> service.submitForReview(STUDENT_ID, WORK_ID, recording(), 60))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("без записи");
        verifyNoInteractions(workRecordingService);
        verify(studentWorkRepository, never()).save(any());
    }

    @Test
    void submitForReview_recording_durationIsNormalized() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.IN_PROGRESS);
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());
        MockMultipartFile recording = recording();

        // Нулевая длительность не сохраняется: сервис записи получает null.
        service.submitForReview(STUDENT_ID, WORK_ID, recording, 0);

        verify(workRecordingService).attachRecording(eq(work), same(recording), isNull(), eq(STUDENT_ID));
    }

    @Test
    void submitForReview_returnsExecutionVariant() {
        StudentWork work = StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(Task.builder().mechanic(TaskMechanic.SPEAKING_INTERVIEW).items(List.of()).build())
                .status(TaskAssignmentStatus.ASSIGNED)
                .executionVariant(ExecutionVariant.TEST)
                .build();
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(progressRepository.findByWorkIdWithItem(WORK_ID)).thenReturn(List.of());

        var detail = service.submitForReview(STUDENT_ID, WORK_ID);

        assertThat(detail.getExecutionVariant()).isEqualTo(ExecutionVariant.TEST);
    }

    private static MockMultipartFile recording() {
        // Заголовок WebM (EBML): реальное содержимое сервиса не важно — формат проверяет AudioFileService.
        byte[] webm = {(byte) 0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 0x01, 0x02, 0x03, 0x04};
        return new MockMultipartFile("file", "recording.webm", "audio/webm", webm);
    }

    private static StudentWork speakingWork(Long id, TaskAssignmentStatus status) {
        return StudentWork.builder()
                .id(id)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(Task.builder().mechanic(TaskMechanic.SPEAKING_INTERVIEW).items(List.of()).build())
                .status(status)
                .build();
    }
}
