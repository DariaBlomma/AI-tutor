package com.aitutor.backend.controllers;

import com.aitutor.backend.dto.exammechanic.ExamMechanicDropdownItem;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.services.exammechanic.ExamMechanicService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Drop-down экзамен-механик для формы создания задания. Доступен учителю и админу:
 * путь под /tasks/** (hasRole("TEACHER")), а ADMIN получает и ROLE_TEACHER (см. CustomUserDetails).
 * Отдаёт только ACTIVE-механики выбранного examType; год опционален (дефолт — последний ACTIVE).
 */
@RestController
@RequestMapping("/tasks/exam-mechanics")
@RequiredArgsConstructor
public class ExamMechanicActiveController {

    private final ExamMechanicService examMechanicService;

    @GetMapping("/active")
    public List<ExamMechanicDropdownItem> active(
            @RequestParam ExamType examType,
            @RequestParam(required = false) Integer year) {
        return examMechanicService.activeForDropdown(examType, year);
    }
}
