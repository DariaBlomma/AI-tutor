package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.report.CompletedExamReportsResponse;
import com.aitutor.backend.dto.report.CompletedReportsResponse;
import com.aitutor.backend.dto.report.WorkReportDetailDto;
import com.aitutor.backend.dto.student.StudentWorkResponse;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.report.CompletedReportsService;
import com.aitutor.backend.services.report.TeacherReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

/**
 * Отчёты учителя: прогресс учеников без оценок (только факт выполнения и статистика).
 * Роль TEACHER уже обеспечена правилом /teacher/** в SecurityConfig.
 * Context-path /api добавлен сервером, здесь без /api.
 */
@RestController
@RequestMapping("/teacher")
@RequiredArgsConstructor
public class TeacherReportController {

    private final TeacherReportService teacherReportService;
    private final CompletedReportsService completedReportsService;

    /**
     * Пагинированный список назначений ученика для вкладки «Отчёты».
     * Фильтрация: по статусу, варианту выполнения (executionVariant),
     * по датам зависит от статуса: COMPLETED → completedAt, EXPIRED → deadline,
     * для остальных статусов параметры дат игнорируются.
     */
    @GetMapping("/reports/{studentId}/works")
    public Page<StudentWorkResponse> getStudentWorks(
            @PathVariable Long studentId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String sortDirection,
            @RequestParam(required = false) TaskAssignmentStatus status,
            @RequestParam(required = false) ExecutionVariant executionVariant,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant deadlineFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant deadlineTo,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant deadlineExcludeFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant createdAtFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtTo,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return teacherReportService.getStudentWorks(userDetails.getId(), studentId, page, size,
                sortBy, sortDirection, status, executionVariant, deadlineFrom, deadlineTo, deadlineExcludeFrom,
                createdAtFrom, completedAtFrom, completedAtTo);
    }

    /**
     * Сводка по выполненным заданиям ученика (вкладка «Завершено» → «Обычные задания»).
     * Проверка привязки ученика к учителю — в сервисе. Фильтры: дата выполнения (completedAt),
     * вариант выполнения (executionVariant).
     */
    @GetMapping("/reports/{studentId}/completed")
    public CompletedReportsResponse getCompletedReports(
            @PathVariable Long studentId,
            @RequestParam(required = false) ExecutionVariant executionVariant,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtTo,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return completedReportsService.getTeacherCompleted(userDetails.getId(), studentId,
                completedAtFrom, completedAtTo, executionVariant);
    }

    /**
     * Сводка по экзаменационным заданиям ученика (вкладка «Экзамен»):
     * месяцы → задания ЕГЭ (по механикам) → попытки с первичными баллами.
     * Проверка привязки ученика к учителю — в сервисе.
     */
    @GetMapping("/reports/{studentId}/completed/exam")
    public CompletedExamReportsResponse getExamCompletedReports(
            @PathVariable Long studentId,
            @RequestParam(required = false) ExecutionVariant executionVariant,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtTo,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return completedReportsService.getTeacherExamCompleted(userDetails.getId(), studentId,
                completedAtFrom, completedAtTo, executionVariant);
    }

    /** Детали выполненной работы: текст задания с эталонами + ответы ученика; 409 на невыполненные. */
    @GetMapping("/students/{studentId}/work/{workId}/report")
    public WorkReportDetailDto getWorkDetails(@PathVariable Long studentId,
                                              @PathVariable Long workId,
                                              @AuthenticationPrincipal CustomUserDetails userDetails) {
        return teacherReportService.getWorkDetails(userDetails.getId(), studentId, workId);
    }
}
