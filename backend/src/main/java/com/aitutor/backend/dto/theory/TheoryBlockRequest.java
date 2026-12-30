package com.aitutor.backend.dto.theory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Создание/обновление блока теории: картинки (минимум одна, можно несколько) + описание
 * опционально. Грамматический тип — тот же справочник task_types, что у заданий; страница
 * теории фильтруется по нему. Названия у блока больше нет (UI = картинки + описание).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TheoryBlockRequest {

    /** Картинки блока — минимум одна, порядок сохраняется (загрузка через /api/image/files/upload). */
    @NotEmpty(message = "Загрузите хотя бы одну картинку блока теории")
    private List<
        @NotBlank(message = "Картинки блока теории не должны быть пустыми")
        @Size(max = 500, message = "Слишком длинный URL картинки") String> images;

    @Size(max = 10000, message = "Описание блока теории не длиннее 10000 символов")
    private String text;

    /** Грамматический тип (task_types) — обязателен. */
    @NotNull(message = "Выберите грамматический тип")
    private Long grammarTypeId;
}
