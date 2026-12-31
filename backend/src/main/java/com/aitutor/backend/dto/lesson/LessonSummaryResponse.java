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

/** Урок в составе каталога курса: мета для списка (порядок, уровни, темы, типы). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LessonSummaryResponse {

    private Long id;

    /** Человекочитаемый id — по нему фронт решает, какую вьюху рисовать. */
    private String slug;

    private String title;

    /** Владелец курса урока — фронт прячет правку/удаление на чужих уроках (админ может любой). */
    private Long teacherId;

    private Integer sortOrder;

    private Set<CefrLevel> levels;

    private List<TopicResponse> topics;

    private List<TaskTypeResponse> taskTypes;

    /** Стиль оформления урока: новогодний или обычный. */
    private LessonStyle style;

    /** Собран ли контент секций (сам контент в список не входит — он бывает большим). */
    private Boolean hasContent;
}
