package com.aitutor.backend.services.report;

import com.aitutor.backend.dto.report.CompletedExamReportsResponse;
import com.aitutor.backend.dto.report.ExamAttempt;
import com.aitutor.backend.dto.report.ExamMonthReport;
import com.aitutor.backend.dto.report.ExamTaskReportRow;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.mappers.report.CompletedReportMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

/**
 * Агрегация экзаменационного отчёта (вкладка «Экзамен»):
 * группировка по месяцам (от новых к старым) и заданиям ЕГЭ, средний балл по заданию,
 * «Итого за месяц» = сумма средних баллов.
 */
@ExtendWith(MockitoExtension.class)
class CompletedReportsServiceExamTest {

    private static final Long STUDENT_ID = 7L;

    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;
    @Mock
    private CompletedReportMapper mapper;

    private CompletedReportsService service;

    @BeforeEach
    void setUp() {
        service = new CompletedReportsService(studentWorkRepository,
                new StudentAccessService(studentProfileRepository), mapper);
    }

    @Test
    void examAggregation_groupsByMonthAndMechanic_sumsAveragesIntoMonthTotal() {
        ExamMechanic listening = mechanic(1L, "1", "1. Аудирование");
        ExamMechanic grammar = mechanic(2L, "19-24", "19-24. Грамматика");

        StudentWork novFirst = work(11L, listening, Instant.parse("2026-11-06T12:00:00Z"));
        StudentWork novSecond = work(12L, listening, Instant.parse("2026-11-24T12:00:00Z"));
        StudentWork novGrammar = work(13L, grammar, Instant.parse("2026-11-12T12:00:00Z"));
        StudentWork octListening = work(14L, listening, Instant.parse("2026-10-12T12:00:00Z"));

        when(studentWorkRepository.findAll(any(Specification.class)))
                .thenReturn(List.of(novSecond, octListening, novFirst, novGrammar));
        when(studentWorkRepository.exists(any(Specification.class))).thenReturn(true);
        stubAttempt(novFirst, 2);
        stubAttempt(novSecond, 1);
        stubAttempt(novGrammar, 2);
        stubAttempt(octListening, 0);

        CompletedExamReportsResponse response = service.getStudentExamCompleted(STUDENT_ID, null, null, null);

        assertThat(response.isAnyCompletedExamWorks()).isTrue();
        assertThat(response.getMonths()).hasSize(2);

        // Ноябрь: две строки («1» → «19-24»), попытки отсортированы по дате.
        ExamMonthReport november = response.getMonths().get(0);
        assertThat(november.getYear()).isEqualTo(2026);
        assertThat(november.getMonth()).isEqualTo(11);
        assertThat(november.getRows()).hasSize(2);

        ExamTaskReportRow listeningRow = november.getRows().get(0);
        assertThat(listeningRow.getExamTaskNumber()).isEqualTo("1");
        assertThat(listeningRow.getExamTaskName()).isEqualTo("1. Аудирование");
        assertThat(listeningRow.getMechanic()).isEqualTo("MATCHING");
        assertThat(listeningRow.getMaxScore()).isEqualTo(2);
        assertThat(listeningRow.getAttempts()).extracting(ExamAttempt::getWorkId)
                .containsExactly(11L, 12L);
        // (2 + 1) / 2 = 1.5
        assertThat(listeningRow.getAverageScore()).isEqualTo(1.5);

        ExamTaskReportRow grammarRow = november.getRows().get(1);
        assertThat(grammarRow.getExamTaskNumber()).isEqualTo("19-24");
        assertThat(grammarRow.getAverageScore()).isEqualTo(2.0);

        // Итого за ноябрь — сумма средних баллов по заданиям: 1.5 + 2.0 = 3.5
        assertThat(november.getTotalScore()).isEqualTo(3.5);

        // Октябрь: одна попытка с нулём.
        ExamMonthReport october = response.getMonths().get(1);
        assertThat(october.getMonth()).isEqualTo(10);
        assertThat(october.getRows()).hasSize(1);
        assertThat(october.getRows().get(0).getAverageScore()).isEqualTo(0.0);
        assertThat(october.getTotalScore()).isEqualTo(0.0);
    }

    @Test
    void examAggregation_noWorksAtAll_anyCompletedExamWorksFalse() {
        when(studentWorkRepository.findAll(any(Specification.class))).thenReturn(List.of());
        when(studentWorkRepository.exists(any(Specification.class))).thenReturn(false);

        CompletedExamReportsResponse response = service.getStudentExamCompleted(STUDENT_ID, null, null, null);

        assertThat(response.getMonths()).isEmpty();
        assertThat(response.isAnyCompletedExamWorks()).isFalse();
    }

    @Test
    void examAggregation_worksOutsidePeriod_anyCompletedExamWorksTrue() {
        when(studentWorkRepository.findAll(any(Specification.class))).thenReturn(List.of());
        when(studentWorkRepository.exists(any(Specification.class))).thenReturn(true);

        CompletedExamReportsResponse response = service.getStudentExamCompleted(STUDENT_ID,
                Instant.parse("2026-12-01T00:00:00Z"), null, null);

        assertThat(response.getMonths()).isEmpty();
        assertThat(response.isAnyCompletedExamWorks()).isTrue();
    }

    private void stubAttempt(StudentWork work, int score) {
        when(mapper.toExamAttempt(eq(work), any(ExamMechanic.class))).thenReturn(
                ExamAttempt.builder()
                        .workId(work.getId())
                        .completedAt(work.getCompletedAt())
                        .score(score)
                        .maxScore(2)
                        .build());
    }

    private static ExamMechanic mechanic(Long id, String examTaskNumber, String name) {
        return ExamMechanic.builder()
                .id(id)
                .mechanicKey("KEY_" + id)
                .examTaskNumber(examTaskNumber)
                .name(name)
                .mechanic(TaskMechanic.MATCHING)
                .build();
    }

    private static StudentWork work(Long id, ExamMechanic mechanic, Instant completedAt) {
        Task task = Task.builder()
                .examType(ExamType.EGE)
                .mechanic(TaskMechanic.MATCHING)
                .examMechanic(mechanic)
                .build();
        return StudentWork.builder()
                .id(id)
                .task(task)
                .status(TaskAssignmentStatus.COMPLETED)
                .completedAt(completedAt)
                .build();
    }
}
