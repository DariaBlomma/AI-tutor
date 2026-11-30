package com.aitutor.backend.services.report;

import com.aitutor.backend.dto.report.CompletedReportsResponse;
import com.aitutor.backend.dto.report.MonthReport;
import com.aitutor.backend.dto.report.TaskAttempt;
import com.aitutor.backend.dto.report.TaskReportRow;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.enums.ExamType;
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
 * Сводка по ВЫПОЛНЕННЫМ заданиям (вкладка «Завершено» → «Обычные задания»).
 * Отдаёт готовую древовидную структуру: месяцы (от новых к старым) → строки заданий
 * (сгруппированы по taskId) → попытки. Фильтрация — по статусу COMPLETED и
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

    /** Сводка по собственным выполненным работам ученика. exam=true — экзамен (заглушка). */
    @Transactional(readOnly = true)
    public CompletedReportsResponse getStudentCompleted(Long studentId,
                                                        Instant completedAtFrom, Instant completedAtTo,
                                                        boolean exam) {
        if (exam) {
            return emptyExamNotImplemented();
        }
        return build(loadCompletedWorks(studentId, completedAtFrom, completedAtTo));
    }

    /** Сводка по выполненным работам выбранного ученика (с проверкой привязки к учителю). */
    @Transactional(readOnly = true)
    public CompletedReportsResponse getTeacherCompleted(Long teacherId, Long studentId,
                                                        Instant completedAtFrom, Instant completedAtTo,
                                                        boolean exam) {
        assertTeacherOwnsStudent(teacherId, studentId);
        if (exam) {
            return emptyExamNotImplemented();
        }
        return build(loadCompletedWorks(studentId, completedAtFrom, completedAtTo));
    }

    /**
     * Отчёт по экзаменационным заданиям пока не реализован — всегда отдаём пустой список.
     * TODO: реализовать агрегацию экзаменов (task.examType != null) в отдельной итерации.
     */
    private CompletedReportsResponse emptyExamNotImplemented() {
        log.debug("Запрошен отчёт по экзаменационным заданиям — раздел в разработке, возвращаем пустой список");
        return CompletedReportsResponse.builder()
                .months(List.of())
                .build();
    }

    // ---------- загрузка и агрегация ----------

    private List<StudentWork> loadCompletedWorks(Long studentId, Instant from, Instant to) {
        // Обычные задания — только работы с examType = NONE (обычное задание, не экзамен).
        Specification<StudentWork> spec = Specification.<StudentWork>where((root, query, cb) ->
                cb.and(
                        cb.equal(root.get("student").get("id"), studentId),
                        cb.equal(root.get("status"), TaskAssignmentStatus.COMPLETED),
                        cb.isNull(root.get("deletedAt")),
                        cb.equal(root.get("task").get("examType"), ExamType.NONE)
                )
        );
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
                .mechanic(mapper.mechanic(task))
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
}
