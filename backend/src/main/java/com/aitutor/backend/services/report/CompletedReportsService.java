package com.aitutor.backend.services.report;

import com.aitutor.backend.dto.report.CompletedExamReportsResponse;
import com.aitutor.backend.dto.report.CompletedReportsResponse;
import com.aitutor.backend.dto.report.ExamAttempt;
import com.aitutor.backend.dto.report.ExamMonthReport;
import com.aitutor.backend.dto.report.ExamTaskReportRow;
import com.aitutor.backend.dto.report.MonthReport;
import com.aitutor.backend.dto.report.TaskAttempt;
import com.aitutor.backend.dto.report.TaskReportRow;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.mappers.report.CompletedReportMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Сводка по ВЫПОЛНЕННЫМ заданиям (вкладка «Завершено»).
 * Отдаёт готовую древовидную структуру: месяцы (от новых к старым) → строки заданий
 * → попытки. Два среза: обычные задания (examType = NONE) и экзаменационные (examType != NONE,
 * группировка по механике ЕГЭ, баллы по модели scoring). Фильтрация — по статусу COMPLETED и
 * диапазону completedAt (параметры дат приходят с фронта из существующих чипов периода).
 * Логика общая для ученика и учителя; права учителя проверяются через привязку ученика.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CompletedReportsService {

    private final StudentWorkRepository studentWorkRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final CompletedReportMapper mapper;

    /** Сводка по собственным выполненным работам ученика (обычные задания). */
    @Transactional(readOnly = true)
    public CompletedReportsResponse getStudentCompleted(Long studentId,
                                                        Instant completedAtFrom, Instant completedAtTo,
                                                        ExecutionVariant executionVariant) {
        return build(loadCompletedWorks(studentId, completedAtFrom, completedAtTo, executionVariant));
    }

    /** Сводка по выполненным работам выбранного ученика (с проверкой привязки к учителю). */
    @Transactional(readOnly = true)
    public CompletedReportsResponse getTeacherCompleted(Long teacherId, Long studentId,
                                                        Instant completedAtFrom, Instant completedAtTo,
                                                        ExecutionVariant executionVariant) {
        assertTeacherOwnsStudent(teacherId, studentId);
        return build(loadCompletedWorks(studentId, completedAtFrom, completedAtTo, executionVariant));
    }

    /** Сводка по собственным экзаменационным работам ученика (вкладка «Экзамен»). */
    @Transactional(readOnly = true)
    public CompletedExamReportsResponse getStudentExamCompleted(Long studentId,
                                                                Instant completedAtFrom, Instant completedAtTo,
                                                                ExecutionVariant executionVariant) {
        return buildExam(studentId, completedAtFrom, completedAtTo, executionVariant);
    }

    /** Сводка по экзаменационным работам выбранного ученика (с проверкой привязки к учителю). */
    @Transactional(readOnly = true)
    public CompletedExamReportsResponse getTeacherExamCompleted(Long teacherId, Long studentId,
                                                                Instant completedAtFrom, Instant completedAtTo,
                                                                ExecutionVariant executionVariant) {
        assertTeacherOwnsStudent(teacherId, studentId);
        return buildExam(studentId, completedAtFrom, completedAtTo, executionVariant);
    }

    // ---------- загрузка и агрегация ----------

    private List<StudentWork> loadCompletedWorks(Long studentId, Instant from, Instant to,
                                                 ExecutionVariant executionVariant) {
        // Обычные задания — только работы с examType = NONE (обычное задание, не экзамен).
        Specification<StudentWork> spec = Specification.<StudentWork>where((root, query, cb) ->
                cb.and(
                        cb.equal(root.get("student").get("id"), studentId),
                        cb.equal(root.get("status"), TaskAssignmentStatus.COMPLETED),
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("task").get("examType"), ExamType.NONE)
                )
        );
        if (executionVariant != null) {
            final ExecutionVariant ev = executionVariant;
            spec = spec.and((root, query, cb) -> cb.equal(root.get("executionVariant"), ev));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("completedAt"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("completedAt"), to));
        }
        return studentWorkRepository.findAll(spec);
    }

    private CompletedReportsResponse build(List<StudentWork> works) {
        ZoneId zone = ZoneId.systemDefault();

        // Месяц -> (taskId -> попытки одной и той же работы/задания в этом месяце).
        Map<YearMonth, Map<Long, List<StudentWork>>> byMonth = new LinkedHashMap<>();
        for (StudentWork work : works) {
            if (work.getCompletedAt() == null || work.getTask() == null) {
                continue;
            }
            YearMonth ym = YearMonth.from(work.getCompletedAt().atZone(zone));
            byMonth.computeIfAbsent(ym, key -> new LinkedHashMap<>())
                    .computeIfAbsent(work.getTask().getId(), key -> new ArrayList<>())
                    .add(work);
        }

        List<MonthReport> months = byMonth.entrySet().stream()
                .sorted(Map.Entry.<YearMonth, Map<Long, List<StudentWork>>>comparingByKey(Comparator.reverseOrder()))
                .map(entry -> toMonthReport(entry.getKey(), entry.getValue()))
                .toList();

        return CompletedReportsResponse.builder()
                .months(months)
                .build();
    }

    private MonthReport toMonthReport(YearMonth ym, Map<Long, List<StudentWork>> worksByTask) {
        List<TaskReportRow> rows = worksByTask.values().stream()
                .map(this::toRow)
                .sorted(Comparator.comparing(TaskReportRow::getMechanic,
                        Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();

        // Средний процент за месяц — среднее арифметическое percent всех попыток месяца.
        int averagePercent = (int) Math.round(
                rows.stream()
                        .flatMap(row -> row.getAttempts().stream())
                        .mapToInt(TaskAttempt::getPercent)
                        .average()
                        .orElse(0.0));

        return MonthReport.builder()
                .year(ym.getYear())
                .month(ym.getMonthValue())
                .averagePercent(averagePercent)
                .rows(rows)
                .build();
    }

    private TaskReportRow toRow(List<StudentWork> worksForTask) {
        Task task = worksForTask.get(0).getTask();
        List<TaskAttempt> attempts = worksForTask.stream()
                .map(mapper::toAttempt)
                .sorted(Comparator.comparing(TaskAttempt::getCompletedAt,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        return TaskReportRow.builder()
                .mechanic(task.getMechanic().name())
                .grammarTypes(mapper.grammarTypes(task))
                .topics(mapper.topics(task))
                .levels(mapper.levels(task))
                .attempts(attempts)
                .build();
    }

    private void assertTeacherOwnsStudent(Long teacherId, Long studentId) {
        boolean owns = studentProfileRepository.findByTeacherId(teacherId).stream()
                .anyMatch(p -> p.getUser().getId().equals(studentId));
        if (!owns) {
            throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
        }
    }

    // ---------- экзаменационные задания ----------

    private CompletedExamReportsResponse buildExam(Long studentId, Instant from, Instant to,
                                                   ExecutionVariant executionVariant) {
        ZoneId zone = ZoneId.systemDefault();

        // Месяц -> (examMechanicId -> попытки одного задания в этом месяце).
        Map<YearMonth, Map<Long, List<StudentWork>>> byMonth = new LinkedHashMap<>();
        for (StudentWork work : loadCompletedExamWorks(studentId, from, to, executionVariant)) {
            if (work.getCompletedAt() == null || work.getTask() == null
                    || work.getTask().getExamMechanic() == null) {
                continue;
            }
            YearMonth ym = YearMonth.from(work.getCompletedAt().atZone(zone));
            byMonth.computeIfAbsent(ym, key -> new LinkedHashMap<>())
                    .computeIfAbsent(work.getTask().getExamMechanic().getId(), key -> new ArrayList<>())
                    .add(work);
        }

        List<ExamMonthReport> months = byMonth.entrySet().stream()
                .sorted(Map.Entry.<YearMonth, Map<Long, List<StudentWork>>>comparingByKey(Comparator.reverseOrder()))
                .map(entry -> toExamMonthReport(entry.getKey(), entry.getValue()))
                .toList();

        return CompletedExamReportsResponse.builder()
                .months(months)
                .anyCompletedExamWorks(hasCompletedExamWorks(studentId))
                .build();
    }

    private ExamMonthReport toExamMonthReport(YearMonth ym, Map<Long, List<StudentWork>> worksByMechanic) {
        List<ExamTaskReportRow> rows = worksByMechanic.values().stream()
                .map(this::toExamRow)
                .sorted(Comparator.comparing(ExamTaskReportRow::getExamTaskNumber,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        // Итого за месяц — сумма средних баллов по всем заданиям месяца.
        double totalScore = round2(rows.stream()
                .mapToDouble(ExamTaskReportRow::getAverageScore)
                .sum());

        return ExamMonthReport.builder()
                .year(ym.getYear())
                .month(ym.getMonthValue())
                .totalScore(totalScore)
                .rows(rows)
                .build();
    }

    private ExamTaskReportRow toExamRow(List<StudentWork> worksForMechanic) {
        ExamMechanic mechanic = worksForMechanic.get(0).getTask().getExamMechanic();
        List<ExamAttempt> attempts = worksForMechanic.stream()
                .map(work -> mapper.toExamAttempt(work, mechanic))
                .sorted(Comparator.comparing(ExamAttempt::getCompletedAt,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();

        // Средний балл — среднее арифметическое первичных баллов попыток задания за месяц.
        double averageScore = round2(attempts.stream()
                .mapToInt(ExamAttempt::getScore)
                .average()
                .orElse(0.0));

        return ExamTaskReportRow.builder()
                .examTaskNumber(mechanic.getExamTaskNumber())
                .examTaskName(mechanic.getName())
                .mechanic(mechanic.getMechanic() != null ? mechanic.getMechanic().name() : null)
                .maxScore(attempts.isEmpty() ? 0 : attempts.get(0).getMaxScore())
                .averageScore(averageScore)
                .attempts(attempts)
                .build();
    }

    private List<StudentWork> loadCompletedExamWorks(Long studentId, Instant from, Instant to,
                                                     ExecutionVariant executionVariant) {
        // Экзаменационные задания — работы с examType != NONE (EGE/OGE).
        Specification<StudentWork> spec = completedExamSpec(studentId);
        if (executionVariant != null) {
            final ExecutionVariant ev = executionVariant;
            spec = spec.and((root, query, cb) -> cb.equal(root.get("executionVariant"), ev));
        }
        if (from != null) {
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("completedAt"), from));
        }
        if (to != null) {
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("completedAt"), to));
        }
        return studentWorkRepository.findAll(spec);
    }

    /**
     * Выполнял ли ученик экзаменационные задания вообще (без учёта периода) —
     * для выбора пустого состояния вкладки «Экзамен» на фронте.
     */
    private boolean hasCompletedExamWorks(Long studentId) {
        return studentWorkRepository.exists(completedExamSpec(studentId));
    }

    private Specification<StudentWork> completedExamSpec(Long studentId) {
        return Specification.<StudentWork>where((root, query, cb) ->
                cb.and(
                        cb.equal(root.get("student").get("id"), studentId),
                        cb.equal(root.get("status"), TaskAssignmentStatus.COMPLETED),
                        cb.isNull(root.get("deletedAt")),
                        cb.notEqual(root.get("task").get("examType"), ExamType.NONE)
                )
        );
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
