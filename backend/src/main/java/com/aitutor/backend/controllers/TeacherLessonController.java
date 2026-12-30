package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.lesson.LessonRequest;
import com.aitutor.backend.dto.lesson.LessonResponse;
import com.aitutor.backend.dto.lesson.LessonUpdateRequest;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.mappers.LessonMapper;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.services.lesson.LessonService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Запись уроков учебного каталога — только учитель: путь под /teacher/**
 * (закрыт матчером hasAnyRole("TEACHER", "ADMIN")).
 */
@RestController
@RequestMapping("/teacher/lessons")
@RequiredArgsConstructor
public class TeacherLessonController {

    private final LessonService lessonService;
    private final LessonMapper lessonMapper;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LessonResponse create(@Valid @RequestBody LessonRequest request,
                                 @AuthenticationPrincipal CustomUserDetails userDetails) {
        Lesson lesson = lessonService.create(request, userDetails.getId());
        return lessonMapper.toResponse(lesson);
    }

    /** Обновление мета + контента секций. Слаг и курс не меняются. */
    @PutMapping("/{id}")
    public LessonResponse update(@PathVariable Long id,
                                 @Valid @RequestBody LessonUpdateRequest request,
                                 @AuthenticationPrincipal CustomUserDetails userDetails) {
        Lesson lesson = lessonService.update(id, request, userDetails.getId());
        return lessonMapper.toResponse(lesson);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails userDetails) {
        lessonService.delete(id, userDetails.getId());
    }
}
