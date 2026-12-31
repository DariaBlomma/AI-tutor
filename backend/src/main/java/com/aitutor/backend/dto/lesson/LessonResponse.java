package com.aitutor.backend.dto.lesson;

import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.LessonStyle;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Set;

/** Детали урока: всё, что нужно странице урока (заголовок, слаг, уровни, темы, типы, контент). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LessonResponse {

    private Long id;

    /** Человекочитаемый id — по нему фронт решает, какую вьюху рисовать. */
    private String slug;

    private String title;

    private Integer sortOrder;

    private Long courseId;

    private String courseName;

    /** Владелец курса урока — фронт прячет правку/удаление на чужих уроках (админ может любой). */
    private Long teacherId;

    private Set<CefrLevel> levels;

    private List<TopicResponse> topics;

    private List<TaskTypeResponse> taskTypes;

    /** Стиль оформления урока: новогодний или обычный. */
    private LessonStyle style;

    /** Контент секций урока — JSON-строка { version, sections: [...] }; NULL — ещё не собран. */
    private String content;
}
