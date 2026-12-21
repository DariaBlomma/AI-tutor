package com.aitutor.backend.mappers.report;

import com.aitutor.backend.dto.report.ExamAttempt;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.WorkReview;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.WorkReviewRepository;
import com.aitutor.backend.services.report.ExamScoreCalculator;
import com.aitutor.backend.services.task.TaskItemAnswers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Баллы попытки на вкладке «Экзамен»: для устных работ — из проверки учителя (work_reviews,
 * scoring_model = manual), для остальных — авто-подсчёт по модели scoring.
 */
@ExtendWith(MockitoExtension.class)
class CompletedReportMapperSpeakingTest {

    @Mock
    private StudentWorkItemProgressRepository progressRepository;
    @Mock
    private ExamScoreCalculator scoreCalculator;
    @Mock
    private TaskItemAnswers taskItemAnswers;
    @Mock
    private WorkReviewRepository workReviewRepository;

    private CompletedReportMapper mapper;

    @BeforeEach
    void setUp() {
        mapper = new CompletedReportMapper(progressRepository, scoreCalculator,
                taskItemAnswers, workReviewRepository);
    }

    @Test
    void speakingAttempt_scoreFromReview() {
        ExamMechanic mechanic = mechanic(TaskMechanic.SPEAKING_INTERVIEW, "{\"model\":\"manual\",\"maxScore\":5}");
        StudentWork work = workOf(11L);
        when(workReviewRepository.findByStudentWorkId(11L))
                .thenReturn(Optional.of(WorkReview.builder().score(4).build()));
        when(scoreCalculator.maxScore(mechanic)).thenReturn(5);

        ExamAttempt attempt = mapper.toExamAttempt(work, mechanic);

        assertThat(attempt.getScore()).isEqualTo(4);
        assertThat(attempt.getMaxScore()).isEqualTo(5);
        verifyNoInteractions(progressRepository, taskItemAnswers);
    }

    @Test
    void speakingAttempt_noReview_isZero() {
        ExamMechanic mechanic = mechanic(TaskMechanic.SPEAKING_QUESTIONS, "{\"model\":\"manual\",\"maxScore\":4}");
        when(workReviewRepository.findByStudentWorkId(11L)).thenReturn(Optional.empty());
        when(scoreCalculator.maxScore(mechanic)).thenReturn(4);

        ExamAttempt attempt = mapper.toExamAttempt(workOf(11L), mechanic);

        assertThat(attempt.getScore()).isEqualTo(0);
        assertThat(attempt.getMaxScore()).isEqualTo(4);
    }

    @Test
    void speakingAttempt_missingMaxScore_isZero() {
        ExamMechanic mechanic = mechanic(TaskMechanic.SPEAKING_QUESTIONS, "{\"model\":\"manual\"}");
        when(workReviewRepository.findByStudentWorkId(11L)).thenReturn(Optional.empty());
        when(scoreCalculator.maxScore(mechanic)).thenReturn(null);

        ExamAttempt attempt = mapper.toExamAttempt(workOf(11L), mechanic);

        assertThat(attempt.getMaxScore()).isEqualTo(0);
    }

    @Test
    void nonSpeakingAttempt_usesCalculator() {
        ExamMechanic mechanic = mechanic(TaskMechanic.MATCHING,
                "{\"model\":\"per_correct\",\"pointsPerCorrect\":1,\"expectedAnswers\":6}");
        when(progressRepository.findByWorkIdWithItem(11L)).thenReturn(List.of());
        when(taskItemAnswers.countCorrectAnswers(List.of())).thenReturn(5);
        when(scoreCalculator.calculate(eq(mechanic), eq(5), eq(0)))
                .thenReturn(new ExamScoreCalculator.ExamScore(5, 6));

        ExamAttempt attempt = mapper.toExamAttempt(workOf(11L), mechanic);

        assertThat(attempt.getScore()).isEqualTo(5);
        assertThat(attempt.getMaxScore()).isEqualTo(6);
        verifyNoInteractions(workReviewRepository);
    }

    private static ExamMechanic mechanic(TaskMechanic taskMechanic, String scoring) {
        return ExamMechanic.builder()
                .mechanicKey("EGE_SPEAKING_QUESTIONS")
                .examType(ExamType.EGE)
                .mechanic(taskMechanic)
                .scoring(scoring)
                .build();
    }

    private static StudentWork workOf(Long id) {
        return StudentWork.builder()
                .id(id)
                .task(Task.builder().examType(ExamType.EGE).mechanic(TaskMechanic.MATCHING).build())
                .build();
    }
}
