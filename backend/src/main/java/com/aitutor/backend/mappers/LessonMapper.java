package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.lesson.LessonResponse;
import com.aitutor.backend.dto.lesson.LessonSummaryResponse;
import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.enums.CefrLevel;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Set;

/** Маппинг урока учебного каталога в DTO (список в курсе / деталь). */
@Component
public class LessonMapper {

    public LessonSummaryResponse toSummary(Lesson lesson) {
        return LessonSummaryResponse.builder()
                .id(lesson.getId())
                .slug(lesson.getSlug())
                .title(lesson.getTitle())
                .teacherId(lesson.getCourse().getTeacher().getId())
                .sortOrder(lesson.getSortOrder())
                // Копия, а не ссылка: уровни — @ElementCollection LAZY, сериализация JSON идёт
                // уже после закрытия сессии; итерация (Set.copyOf) внутри транзакции их инициализирует.
                .levels(copyLevels(lesson))
                .topics(toTopics(lesson))
                .taskTypes(toTaskTypes(lesson))
                .style(lesson.getStyle() == null ? com.aitutor.backend.enums.LessonStyle.CASUAL : lesson.getStyle())
                .hasContent(lesson.getContent() != null && !lesson.getContent().isBlank())
                .build();
    }

    public LessonResponse toResponse(Lesson lesson) {
        return LessonResponse.builder()
                .id(lesson.getId())
                .slug(lesson.getSlug())
                .title(lesson.getTitle())
                .sortOrder(lesson.getSortOrder())
                .courseId(lesson.getCourse().getId())
                .courseName(lesson.getCourse().getName())
                .teacherId(lesson.getCourse().getTeacher().getId())
                .levels(copyLevels(lesson))
                .topics(toTopics(lesson))
                .taskTypes(toTaskTypes(lesson))
                .style(lesson.getStyle() == null ? com.aitutor.backend.enums.LessonStyle.CASUAL : lesson.getStyle())
                .content(lesson.getContent())
                .build();
    }

    private Set<CefrLevel> copyLevels(Lesson lesson) {
        return lesson.getLevels() == null ? Set.of() : Set.copyOf(lesson.getLevels());
    }

    private List<TopicResponse> toTopics(Lesson lesson) {
        return lesson.getTopics().stream()
                .sorted(Comparator.comparing(t -> t.getName() == null ? "" : t.getName()))
                .map(t -> TopicResponse.builder().id(t.getId()).name(t.getName()).build())
                .toList();
    }

    private List<TaskTypeResponse> toTaskTypes(Lesson lesson) {
        return lesson.getTaskTypes().stream()
                .sorted(Comparator.comparing(t -> t.getName() == null ? "" : t.getName()))
                .map(t -> TaskTypeResponse.builder().id(t.getId()).name(t.getName()).build())
                .toList();
    }
}
