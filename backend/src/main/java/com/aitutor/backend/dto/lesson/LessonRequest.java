package com.aitutor.backend.dto.lesson;

import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.LessonStyle;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Set;

/** Создание урока учебного каталога (модули не используются — уроки вешаются прямо на курс). */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class LessonRequest {

    @NotNull(message = "Выберите курс")
    private Long courseId;

    @NotBlank(message = "Название урока обязательно")
    @Size(max = 200, message = "Название урока не длиннее 200 символов")
    private String title;

    /** Уровни CEFR — те же, что у заданий: от одного до двух. */
    @NotEmpty(message = "Выберите хотя бы один уровень языка")
    @Size(min = 1, max = 2, message = "Максимум 2 уровня языка")
    private Set<CefrLevel> levels;

    /** Лексические темы — тот же справочник, что у заданий (необязательно). */
    private List<Long> topicIds;

    /** Грамматические типы — тот же справочник, что у заданий (необязательно). */
    private List<Long> taskTypeIds;

    /** Стиль оформления урока (необязательно; по умолчанию CASUAL). */
    private LessonStyle style;

    /** Контент секций урока — JSON-строка { version, sections: [...] } (необязательно). */
    private String content;
}
