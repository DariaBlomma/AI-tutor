package com.aitutor.backend.services.speaking;

import com.aitutor.backend.dto.speaking.AudioTranscriptionDto;
import com.aitutor.backend.dto.speaking.SpeakingReviewSaveRequest;
import com.aitutor.backend.dto.speaking.WorkRecordingDto;
import com.aitutor.backend.dto.speaking.WorkReviewDto;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.WorkReview;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.enums.TranscriptionStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.WorkReviewRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import com.aitutor.backend.services.audio.WorkRecordingService;
import com.aitutor.backend.services.audio.WorkRecordingService.WorkRecordingView;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Проверка устной работы учителем: права (чужой ученик — 403), только устные механики,
 * статусы (сдать можно только «На проверке», править можно и «Выполнено»), балл 0..maxScore
 * из scoring механики, апсерт и переход PENDING_REVIEW → COMPLETED. Запись ответа ученика
 * и её расшифровка приходят в форму из WorkRecordingService, ручной повтор — туда же.
 */
@ExtendWith(MockitoExtension.class)
class SpeakingReviewServiceTest {

    private static final Long TEACHER_ID = 1L;
    private static final Long STUDENT_ID = 7L;
    private static final Long WORK_ID = 42L;

    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private WorkReviewRepository workReviewRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private WorkRecordingService workRecordingService;

    private SpeakingReviewService service;
    private StudentAccessService studentAccessService;

    @BeforeEach
    void setUp() {
        studentAccessService = new StudentAccessService(studentProfileRepository);
        service = new SpeakingReviewService(studentWorkRepository, workReviewRepository,
                userRepository, studentAccessService, JsonMapper.builder().build(), workRecordingService);
    }

    // ---------- getReviewForm ----------

    @Test
    void getReviewForm_returnsTaskDataQuestionsMaxScore() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4));
        stubLoad(work);
        when(workRecordingService.viewOf(work)).thenReturn(WorkRecordingView.NONE);

        var form = service.getReviewForm(TEACHER_ID, WORK_ID);

        assertThat(form.getWorkId()).isEqualTo(WORK_ID);
        assertThat(form.getTaskName()).isEqualTo("Устная часть: Задание 2");
        assertThat(form.getTaskInstruction()).isEqualTo("Инструкция");
        assertThat(form.getMechanic()).isEqualTo(TaskMechanic.SPEAKING_QUESTIONS);
        assertThat(form.getQuestions()).containsExactly("Вопрос 1", "Вопрос 2");
        assertThat(form.getMaxScore()).isEqualTo(4);
        assertThat(form.getReview()).isNull();
        assertThat(form.getStudentName()).isEqualTo("Аня Петрова");
        assertThat(form.getRecording()).isNull();
        assertThat(form.isRecordingPurged()).isFalse();
        assertThat(form.getTranscription()).isNull();
    }

    @Test
    void getReviewForm_withRecording_returnsRecordingAndTranscription() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4));
        stubLoad(work);
        WorkRecordingDto recording = WorkRecordingDto.builder()
                .audioUrl("/audio/files/11111111-1111-1111-1111-111111111111")
                .durationSeconds(95)
                .submittedAt(Instant.parse("2026-12-25T10:00:00Z"))
                .build();
        AudioTranscriptionDto transcription = AudioTranscriptionDto.builder()
                .status(TranscriptionStatus.READY)
                .text("Hello!\n\nMy name is Ann.")
                .build();
        when(workRecordingService.viewOf(work)).thenReturn(new WorkRecordingView(recording, transcription, false));

        var form = service.getReviewForm(TEACHER_ID, WORK_ID);

        assertThat(form.getRecording()).isSameAs(recording);
        assertThat(form.getTranscription()).isSameAs(transcription);
        assertThat(form.isRecordingPurged()).isFalse();
    }

    @Test
    void getReviewForm_purgedRecording_flagsPurged() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.COMPLETED, mechanicWithScoring(4));
        stubLoad(work);
        when(workRecordingService.viewOf(work)).thenReturn(new WorkRecordingView(null, null, true));

        var form = service.getReviewForm(TEACHER_ID, WORK_ID);

        assertThat(form.getRecording()).isNull();
        assertThat(form.isRecordingPurged()).isTrue();
    }

    @Test
    void getReviewForm_foreignStudent_isForbidden() {
        stubLoad(speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4)));
        when(studentProfileRepository.findByTeacherId(TEACHER_ID)).thenReturn(List.of());

        assertThatThrownBy(() -> service.getReviewForm(TEACHER_ID, WORK_ID))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void getReviewForm_notSpeaking_isRejected() {
        Task task = Task.builder().mechanic(TaskMechanic.GAP_FILL).items(List.of()).build();
        stubLoad(StudentWork.builder()
                .id(WORK_ID)
                .student(User.builder().id(STUDENT_ID).userName("s7").build())
                .task(task)
                .status(TaskAssignmentStatus.PENDING_REVIEW)
                .build());

        assertThatThrownBy(() -> service.getReviewForm(TEACHER_ID, WORK_ID))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("устным заданиям");
    }

    // ---------- retryTranscription ----------

    @Test
    void retryTranscription_delegatesWithOwnershipCheck() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4));
        stubLoad(work);
        AudioTranscriptionDto queued = AudioTranscriptionDto.builder().status(TranscriptionStatus.PENDING).build();
        when(workRecordingService.retryTranscription(work)).thenReturn(queued);

        var result = service.retryTranscription(TEACHER_ID, WORK_ID);

        assertThat(result).isSameAs(queued);
    }

    @Test
    void retryTranscription_foreignStudent_isForbidden() {
        stubLoad(speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4)));
        when(studentProfileRepository.findByTeacherId(TEACHER_ID)).thenReturn(List.of());

        assertThatThrownBy(() -> service.retryTranscription(TEACHER_ID, WORK_ID))
                .isInstanceOf(AccessDeniedException.class);
        verify(workRecordingService, never()).retryTranscription(any());
    }

    // ---------- saveReview ----------

    @Test
    void saveReview_createsReview_andCompletesWork() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4));
        stubLoad(work);
        when(workReviewRepository.findByStudentWorkId(WORK_ID)).thenReturn(Optional.empty());
        when(userRepository.findActiveById(TEACHER_ID)).thenReturn(Optional.of(teacher()));

        WorkReviewDto saved = service.saveReview(TEACHER_ID, WORK_ID, request(3));

        assertThat(saved.getScore()).isEqualTo(3);
        assertThat(saved.getTranscriptHtml()).isEqualTo("<p>Ответ ученика</p>");
        assertThat(saved.getErrorsHtml()).isEqualTo("<p style=\"color:#FF0000\">err</p>");
        // Пустой HTML в необязательном поле не сохраняем.
        assertThat(saved.getCommentHtml()).isNull();

        ArgumentCaptor<WorkReview> captor = ArgumentCaptor.forClass(WorkReview.class);
        verify(workReviewRepository).save(captor.capture());
        assertThat(captor.getValue().getStudentWork()).isSameAs(work);
        assertThat(captor.getValue().getReviewedBy()).isNotNull();
        assertThat(captor.getValue().getScore()).isEqualTo(3);

        assertThat(work.getStatus()).isEqualTo(TaskAssignmentStatus.COMPLETED);
        assertThat(work.getCompletedAt()).isNotNull();
    }

    @Test
    void saveReview_existingReview_updatesWithoutStatusChange() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.COMPLETED, mechanicWithScoring(4));
        stubLoad(work);
        WorkReview existing = WorkReview.builder()
                .id(9L)
                .studentWork(work)
                .transcriptHtml("old")
                .score(2)
                .build();
        when(workReviewRepository.findByStudentWorkId(WORK_ID)).thenReturn(Optional.of(existing));
        when(userRepository.findActiveById(TEACHER_ID)).thenReturn(Optional.of(teacher()));

        service.saveReview(TEACHER_ID, WORK_ID, request(4));

        verify(workReviewRepository).save(existing);
        assertThat(existing.getScore()).isEqualTo(4);
        assertThat(work.getStatus()).isEqualTo(TaskAssignmentStatus.COMPLETED);
    }

    @Test
    void saveReview_wrongStatus_isRejected() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.IN_PROGRESS, mechanicWithScoring(4));
        stubLoad(work);

        assertThatThrownBy(() -> service.saveReview(TEACHER_ID, WORK_ID, request(1)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("IN_PROGRESS");
    }

    @Test
    void saveReview_scoreAboveMax_isRejected() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, mechanicWithScoring(4));
        stubLoad(work);

        assertThatThrownBy(() -> service.saveReview(TEACHER_ID, WORK_ID, request(5)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("максимума задания (4)");
    }

    @Test
    void saveReview_missingMaxScore_isRejected() {
        StudentWork work = speakingWork(WORK_ID, TaskAssignmentStatus.PENDING_REVIEW, null);
        stubLoad(work);

        assertThatThrownBy(() -> service.saveReview(TEACHER_ID, WORK_ID, request(1)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("максимальный балл");
    }

    // ---------- isBlankHtml ----------

    @Test
    void isBlankHtml_emptyMarkup_isBlank() {
        assertThat(SpeakingReviewService.isBlankHtml(null)).isTrue();
        assertThat(SpeakingReviewService.isBlankHtml("   ")).isTrue();
        assertThat(SpeakingReviewService.isBlankHtml("<p></p>")).isTrue();
        assertThat(SpeakingReviewService.isBlankHtml("<p>  <br></p>")).isTrue();
        assertThat(SpeakingReviewService.isBlankHtml("<p>текст</p>")).isFalse();
        assertThat(SpeakingReviewService.isBlankHtml("<p style=\"color:#FF0000\">ошибка</p>")).isFalse();
    }

    @Test
    void maxScore_helperCases() {
        assertThat(service.maxScore(mechanicWithScoring(5))).isEqualTo(5);
        assertThat(service.maxScore(ExamMechanic.builder().mechanicKey("K").scoring("{\"model\":\"per_correct\"}").build()))
                .isNull();
        assertThat(service.maxScore(ExamMechanic.builder().mechanicKey("K").scoring("not-a-json").build()))
                .isNull();
        assertThat(service.maxScore(null)).isNull();
    }

    // ---------- helpers ----------

    private static SpeakingReviewSaveRequest request(int score) {
        return SpeakingReviewSaveRequest.builder()
                .transcriptHtml("<p>Ответ ученика</p>")
                .score(score)
                .errorsHtml("<p style=\"color:#FF0000\">err</p>")
                .commentHtml("<p></p>")
                .build();
    }

    private static ExamMechanic mechanicWithScoring(Integer maxScore) {
        return ExamMechanic.builder()
                .mechanicKey("EGE_SPEAKING_QUESTIONS")
                .examType(ExamType.EGE)
                .mechanic(TaskMechanic.SPEAKING_QUESTIONS)
                .scoring("{\"model\":\"manual\",\"maxScore\":" + maxScore + "}")
                .build();
    }

    private static StudentWork speakingWork(Long id, TaskAssignmentStatus status, ExamMechanic examMechanic) {
        Task task = Task.builder()
                .id(100L)
                .examType(ExamType.EGE)
                .mechanic(TaskMechanic.SPEAKING_QUESTIONS)
                .examMechanic(examMechanic)
                .name("Устная часть: Задание 2")
                .instruction("Инструкция")
                .items(List.of(
                        TaskItem.builder().id(101L).prompt("Вопрос 1").position(0).build(),
                        TaskItem.builder().id(102L).prompt("Вопрос 2").position(1).build()))
                .build();
        return StudentWork.builder()
                .id(id)
                .student(User.builder().id(STUDENT_ID).firstName("Аня").lastName("Петрова").build())
                .task(task)
                .status(status)
                .build();
    }

    private void stubLoad(StudentWork work) {
        when(studentWorkRepository.findByIdAndDeletedAtIsNull(WORK_ID)).thenReturn(Optional.of(work));
        when(studentProfileRepository.findByTeacherId(TEACHER_ID))
                .thenReturn(List.of(profileOf(work.getStudent())));
    }

    private static StudentProfile profileOf(User student) {
        return StudentProfile.builder().user(student).build();
    }

    private static User teacher() {
        return User.builder().id(TEACHER_ID).userName("anna_t").firstName("Анна").lastName("Т").build();
    }
}
