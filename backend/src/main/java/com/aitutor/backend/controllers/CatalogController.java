package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.lesson.CatalogCourseResponse;
import com.aitutor.backend.dto.lesson.LessonResponse;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.lesson.CatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Каталог учебного контента: курсы → уроки (модулей нет). Чтение — обеим ролям
 * (дефолтный matcher authenticated; под /courses/** нельзя — там TEACHER-only).
 */
@RestController
@RequestMapping("/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogService catalogService;

    /** Дерево «курсы → уроки»: учитель видит свои курсы, ученик — курсы своего учителя. */
    @GetMapping("/courses")
    public List<CatalogCourseResponse> getCourses(@AuthenticationPrincipal CustomUserDetails userDetails) {
        return catalogService.getCourses(userDetails.getId(), isTeacher(userDetails));
    }

    /** Деталь урока по слагу (слаг — мост к фронтовой вьюхе). */
    @GetMapping("/lessons/{slug}")
    public LessonResponse getLessonBySlug(@PathVariable String slug,
                                          @AuthenticationPrincipal CustomUserDetails userDetails) {
        return catalogService.getLessonBySlug(slug, userDetails.getId(), isTeacher(userDetails));
    }

    /** ROLE_TEACHER есть и у админа (см. CustomUserDetails.buildAuthorities). */
    private boolean isTeacher(CustomUserDetails userDetails) {
        return userDetails.getAuthorities().stream()
                .anyMatch(authority -> authority.getAuthority().equals("ROLE_TEACHER"));
    }
}
