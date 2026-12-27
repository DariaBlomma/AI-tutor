package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.report.WorkReportDetailDto;
import com.aitutor.backend.dto.student.AssignTasksRequest;
import com.aitutor.backend.dto.student.AssignmentResultResponse;
import com.aitutor.backend.dto.student.StudentProgressOverviewResponse;
import com.aitutor.backend.dto.student.StudentSubmitAnswerRequest;
import com.aitutor.backend.dto.student.StudentSubmitAnswerResponse;
import com.aitutor.backend.dto.student.StudentSubmitMatchingRequest;
import com.aitutor.backend.dto.student.StudentSubmitMatchingResponse;
import com.aitutor.backend.dto.student.StudentWorkCompleteResponse;
import com.aitutor.backend.dto.student.StudentWorkDetailResponse;
import com.aitutor.backend.dto.student.StudentWorkResponse;
import com.aitutor.backend.dto.student.StudentWorkSummaryResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.student.StudentExecutionService;
import com.aitutor.backend.services.student.StudentWorkService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.TaskAssignmentStatus;

import java.time.Instant;
import java.util.List;

/**
 * Назначения заданий ученикам (student_work). Маршруты разведены по ролям в SecurityConfig:
 * /teacher/assignments/** — только TEACHER, /student/work/** — только STUDENT.
 * Context-path /api уже добавлен сервером, здесь без /api.
 */
@RestController
@RequiredArgsConstructor
public class StudentWorkController {

    private final StudentWorkService studentWorkService;
    private final StudentExecutionService studentExecutionService;

    /**
     * Назначить конкретные задания списку учеников (опционально — с дедлайном).
     * Дубли активных назначений молча пропускаются: см. created/skipped в ответе.
     */
    @PostMapping("/teacher/assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentResultResponse assign(@Valid @RequestBody AssignTasksRequest request,
                                           @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentWorkService.assign(userDetails.getId(), request);
    }

    /** Отмена назначения (статус CANCELLED, запись остаётся как история). */
    @PatchMapping("/teacher/assignments/{workId}/cancel")
    public StudentWorkResponse cancel(@PathVariable Long workId,
                                      @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentWorkService.cancel(userDetails.getId(), workId);
    }

    /**
     * «Мои задания» ученика: статусы ASSIGNED / IN_PROGRESS / COMPLETED / CANCELLED / EXPIRED.
     * Пагинация и сортировка (deadline | status | createdAt, direction asc|desc).
     * Фильтрация по статусу (status), варианту выполнения (executionVariant),
     * дедлайну (deadlineFrom / deadlineTo / deadlineExcludeFrom)
     * и createdAt (createdAtFrom) — для UI-пресетов.
     * Для COMPLETED: completedAtFrom / completedAtTo — фильтрация по дате выполнения.
     * Без параметров — поведение как раньше: все работы, свежие сверху (createdAt desc).
     */
    @GetMapping("/student/work")
    public Page<StudentWorkResponse> getMyWork(@AuthenticationPrincipal CustomUserDetails userDetails,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "100") int size,
                                               @RequestParam(required = false) String sort,
                                               @RequestParam(required = false) String direction,
                                               @RequestParam(required = false) TaskAssignmentStatus status,
                                               @RequestParam(required = false) ExecutionVariant executionVariant,
                                               @RequestParam(required = false) Instant deadlineFrom,
                                               @RequestParam(required = false) Instant deadlineTo,
                                               @RequestParam(required = false) Instant deadlineExcludeFrom,
                                               @RequestParam(required = false) Instant createdAtFrom,
                                               @RequestParam(required = false) Instant completedAtFrom,
                                               @RequestParam(required = false) Instant completedAtTo,
                                               @RequestParam(required = false) List<Long> taskIds) {
        return studentWorkService.getMyWorkPage(userDetails.getId(), page, size, sort, direction, status,
                executionVariant, deadlineFrom, deadlineTo, deadlineExcludeFrom, createdAtFrom,
                completedAtFrom, completedAtTo, taskIds);
    }

    /**
     * Краткий прогресс ученика («2 из 5») по актуальным назначениям (ASSIGNED / IN_PROGRESS):
     * число работ, полностью решённых работ, пунктов решено/всего, использованные подсказки.
     */
    @GetMapping("/student/me/progress")
    public StudentProgressOverviewResponse getProgressOverview(
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentWorkService.getProgressOverview(userDetails.getId());
    }

    /** Старт выполнения: ASSIGNED → IN_PROGRESS; возвращает полный контент работы без эталонов. */
    @PostMapping("/student/work/{workId}/start")
    public StudentWorkDetailResponse startWork(@PathVariable Long workId,
                                               @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.start(userDetails.getId(), workId);
    }

    /** Экран выполнения: весь контент задания (без correctAnswer) + прогресс по пунктам. */
    @GetMapping("/student/work/{workId}")
    public StudentWorkDetailResponse getWorkDetail(@PathVariable Long workId,
                                                   @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.getDetail(userDetails.getId(), workId);
    }

    /**
     * Сдача ответа по одному пункту: фронт присылает только ответ ученика,
     * вердикт выносит бэкенд (AnswerChecker). Эталонный ответ в ответе не отдаётся никогда.
     */
    @PostMapping("/student/work/{workId}/items/{itemId}/submit")
    public StudentSubmitAnswerResponse submitItem(@PathVariable Long workId,
                                                  @PathVariable Long itemId,
                                                  @Valid @RequestBody StudentSubmitAnswerRequest request,
                                                  @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.submit(userDetails.getId(), workId, itemId, request);
    }

    /**
     * Сдача ответа по всему matching-заданию одной строкой пар «1A 2B …» (один шаг на всё задание):
     * фронт присылает только ответ ученика, вердикт по каждому пункту выносит бэкенд
     * (эталон — data.correctAnswer), прогресс пишется по всем открытым пунктам сразу.
     */
    @PostMapping("/student/work/{workId}/matching/submit")
    public StudentSubmitMatchingResponse submitMatching(@PathVariable Long workId,
                                                        @Valid @RequestBody StudentSubmitMatchingRequest request,
                                                        @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.submitMatching(userDetails.getId(), workId, request);
    }

    /**
     * Сдача работы ручной проверки: статус «На проверке». Устный ответ ученик записывает в браузере —
     * тогда запрос multipart (file — запись webm/ogg, durationSeconds — её длительность), и расшифровка
     * ставится в очередь сразу после сдачи. Без записи (аудио сдано вне сайта либо запись недоступна) —
     * пустой запрос. Повторная сдача — 409, завершит работу проверка учителя.
     */
    @PostMapping("/student/work/{workId}/submit-for-review")
    public StudentWorkDetailResponse submitForReview(
            @PathVariable Long workId,
            @RequestParam(value = "file", required = false) MultipartFile recording,
            @RequestParam(value = "durationSeconds", required = false) Integer durationSeconds,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.submitForReview(userDetails.getId(), workId, recording, durationSeconds);
    }

    /** Завершение работы: COMPLETED + итоговая статистика. Только когда все пункты SOLVED (force нет). */
    @PostMapping("/student/work/{workId}/complete")
    public StudentWorkCompleteResponse completeWork(@PathVariable Long workId,
                                                    @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.complete(userDetails.getId(), workId);
    }

    /** Экран «Результаты»: агрегаты выполненной работы + длительность решения. */
    @GetMapping("/student/work/{workId}/summary")
    public StudentWorkSummaryResponse getSummary(@PathVariable Long workId,
                                                 @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.getSummary(userDetails.getId(), workId);
    }

    /** Детали выполненной работы: текст задания с эталонами + ответы ученика. Только COMPLETED. */
    @GetMapping("/student/work/{workId}/report")
    public WorkReportDetailDto getWorkReport(@PathVariable Long workId,
                                             @AuthenticationPrincipal CustomUserDetails userDetails) {
        return studentExecutionService.getWorkReport(userDetails.getId(), workId);
    }
}
