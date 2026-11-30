package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.report.CompletedReportsResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.report.CompletedReportsService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/**
 * Отчёты ученика. Роль STUDENT обеспечена правилом /student/** в SecurityConfig.
 * Context-path /api добавлен сервером, здесь без /api.
 */
@RestController
@RequestMapping("/student")
@RequiredArgsConstructor
public class StudentReportController {

    private final CompletedReportsService completedReportsService;

    /**
     * Сводка по выполненным заданиям ученика для вкладки «Завершено» → «Обычные задания».
     * Фильтр по дате выполнения (completedAt) — из существующих чипов периода на фронте.
     * exam=true — экзаменационные задания (пока заглушка: пустой список).
     */
    @GetMapping("/reports/completed")
    public CompletedReportsResponse getCompletedReports(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant completedAtTo,
            @RequestParam(defaultValue = "false") boolean exam) {
        return completedReportsService.getStudentCompleted(userDetails.getId(), completedAtFrom, completedAtTo, exam);
    }
}
