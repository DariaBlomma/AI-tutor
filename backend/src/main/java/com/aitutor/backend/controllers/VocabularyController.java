package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.vocabulary.VocabularyDetailResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewAttemptResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewMarkRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewMarkResponse;
import com.aitutor.backend.dto.vocabulary.VocabularySaveRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyStatisticsResponse;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.vocabulary.VocabularyReviewService;
import com.aitutor.backend.services.vocabulary.VocabularyService;
import com.aitutor.backend.services.vocabulary.VocabularyStatisticsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Словари: список учителя с фильтрами, создание (полная форма и короткая форма на странице урока),
 * чтение и обновление для формы редактирования.
 * Матчер /vocabularies/** — hasAnyRole("TEACHER", "ADMIN") в SecurityConfig.
 */
@RestController
@RequestMapping("/vocabularies")
@RequiredArgsConstructor
public class VocabularyController {

    private final VocabularyService vocabularyService;
    private final VocabularyReviewService reviewService;
    private final VocabularyStatisticsService vocabularyStatisticsService;

    /** Список словарей: общие — любых авторов, индивидуальные — свои; все фильтры опциональны. */
    @GetMapping
    public List<VocabularyListItemResponse> list(
            @RequestParam(required = false) VocabularyScope scope,
            @RequestParam(required = false) VocabularyMode mode,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long studentId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.list(userDetails.getId(), scope, mode, courseId, studentId);
    }

    /** Словарь целиком — форма редактирования. */
    @GetMapping("/{id}")
    public VocabularyDetailResponse getDetail(@PathVariable Long id,
                                              @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.getDetail(id, userDetails.getId());
    }

    /** История и статистика словаря по ученикам: месяцы, streak, выучено, точность; studentId — фильтр. */
    @GetMapping("/{id}/statistics")
    public VocabularyStatisticsResponse statistics(@PathVariable Long id,
                                                   @RequestParam(required = false) Long studentId,
                                                   @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyStatisticsService.statistics(id, userDetails.getId(), studentId);
    }

    /** Старейшая попытка ученика на проверке («Произношение»); studentId — из фильтра списка. */
    @GetMapping("/{id}/review")
    public VocabularyReviewAttemptResponse review(
            @PathVariable Long id,
            @RequestParam Long studentId,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return reviewService.startOrResume(userDetails.getId(), id, studentId);
    }

    /** Отметка слова верно/неверно; последний отмеченный слов завершает проверку и двигает прогресс ученика. */
    @PostMapping("/attempts/{attemptId}/review")
    public VocabularyReviewMarkResponse reviewMark(
            @PathVariable Long attemptId,
            @Valid @RequestBody VocabularyReviewMarkRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails) {
        return reviewService.mark(userDetails.getId(), attemptId, request);
    }

    /** Создание словаря: одно сохранение — один словарь. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public VocabularyDetailResponse create(@Valid @RequestBody VocabularySaveRequest request,
                                           @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.create(request, userDetails.getId());
    }

    /** Обновление словаря: все поля заменяются телом запроса. */
    @PutMapping("/{id}")
    public VocabularyDetailResponse update(@PathVariable Long id,
                                           @Valid @RequestBody VocabularySaveRequest request,
                                           @AuthenticationPrincipal CustomUserDetails userDetails) {
        return vocabularyService.update(id, request, userDetails.getId());
    }

    /** Удаление словаря физически (прогресс и статистика учеников удаляются каскадом): учитель — свой индивидуальный, админ — любой. */
    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails userDetails) {
        vocabularyService.delete(id, userDetails.getId());
    }

    /** Массовое удаление индивидуальных словарей ученика (учитель — свои, админ — все). */
    @DeleteMapping("/by-student/{studentId}")
    public void deleteForStudent(@PathVariable Long studentId, @AuthenticationPrincipal CustomUserDetails userDetails) {
        vocabularyService.deleteForStudent(studentId, userDetails.getId());
    }

    /** Массовое удаление всех словарей курса — только админ. */
    @DeleteMapping("/by-course/{courseId}")
    public void deleteForCourse(@PathVariable Long courseId) {
        vocabularyService.deleteForCourse(courseId);
    }
}
