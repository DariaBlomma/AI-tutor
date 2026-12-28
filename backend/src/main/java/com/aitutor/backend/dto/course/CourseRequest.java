package com.aitutor.backend.dto.course;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Set;

/** Создание/обновление курса. studentIds — привязка учеников, опционально. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CourseRequest {

    @NotBlank(message = "Название курса обязательно")
    @Size(max = 200, message = "Название курса не длиннее 200 символов")
    private String name;

    /** Ученики курса (users с ролью STUDENT, ученики этого учителя). null/пусто — без привязки. */
    private Set<Long> studentIds;
}
