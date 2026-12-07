package com.aitutor.backend.dto.student;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Ответ ученика по всему matching-заданию одной строкой (POST .../matching/submit).
 * Формат: пары «цифра+буква» через пробел (например 1A 2B 3C), где цифра — позиция пункта
 * (1..N), буква — выбранный вариант. Вердикт по каждому пункту выносит бэкенд.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentSubmitMatchingRequest {

    @NotBlank(message = "Ответ не может быть пустым")
    @Size(max = 200, message = "Ответ слишком длинный (максимум 200 символов)")
    private String answer;
}
