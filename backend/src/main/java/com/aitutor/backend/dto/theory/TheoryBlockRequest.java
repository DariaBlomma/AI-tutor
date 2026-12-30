package com.aitutor.backend.dto.theory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Создание/обновление блока теории: картинка (обязательна), описание опционально.
 * Грамматический тип — тот же справочник task_types, что у заданий; страница теории
 * фильтруется по нему. Названия у блока больше нет (UI = картинка + описание).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TheoryBlockRequest {

    /** Картинка блока — обязательна (загрузка через /api/image/files/upload). */
    @NotBlank(message = "Загрузите картинку блока теории")
    @Size(max = 500, message = "Слишком длинный URL картинки")
    private String imageUrl;

    @Size(max = 10000, message = "Описание блока теории не длиннее 10000 символов")
    private String text;

    /** Грамматический тип (task_types) — обязателен. */
    @NotNull(message = "Выберите грамматический тип")
    private Long grammarTypeId;
}
