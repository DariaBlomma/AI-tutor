package com.aitutor.backend.dto.lesson;

import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.enums.CefrLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Set;

/** Детали урока: всё, что нужно странице урока (заголовок, слаг, уровни, темы, типы). */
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

    private Set<CefrLevel> levels;

    private List<TopicResponse> topics;

    private List<TaskTypeResponse> taskTypes;
}
