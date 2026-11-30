package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.exammechanic.ExamMechanicRequest;
import com.aitutor.backend.dto.exammechanic.ExamMechanicResponse;
import com.aitutor.backend.dto.exammechanic.ExamMechanicSummaryResponse;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.services.exammechanic.ExamMechanicService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Каталог экзамен-механик — только ADMIN (закрыто SecurityConfig: /admin/** -> ROLE_ADMIN).
 * CRUD версий: создать, список с фильтрами, карточка, архивировать, soft-delete.
 */
@RestController
@RequestMapping("/admin/exam-mechanics")
@RequiredArgsConstructor
public class ExamMechanicController {

    private final ExamMechanicService examMechanicService;

    @GetMapping
    public List<ExamMechanicSummaryResponse> list(
            @RequestParam(required = false) ExamType examType,
            @RequestParam(required = false) Integer examYear,
            @RequestParam(required = false) ExamMechanicStatus status) {
        return examMechanicService.list(examType, examYear, status);
    }

    @GetMapping("/{id}")
    public ExamMechanicResponse getById(@PathVariable Long id) {
        return examMechanicService.getById(id);
    }

    @PostMapping
    public ResponseEntity<ExamMechanicResponse> create(@Valid @RequestBody ExamMechanicRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(examMechanicService.create(request));
    }

    @PatchMapping("/{id}/archive")
    public ExamMechanicResponse archive(@PathVariable Long id) {
        return examMechanicService.archive(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        examMechanicService.softDelete(id);
        return ResponseEntity.noContent().build();
    }
}
