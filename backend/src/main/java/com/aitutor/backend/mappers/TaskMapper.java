package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.dto.task.TaskItemResponse;
import com.aitutor.backend.dto.task.TaskResponse;
import com.aitutor.backend.dto.task.TaskSummaryResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring",
        uses = {com.aitutor.backend.mappers.TopicMapper.class,
                com.aitutor.backend.mappers.TaskTypeMapper.class})
public interface TaskMapper {

    @Mapping(source = "parentTask.id", target = "parentTaskId")
    @Mapping(source = "createdBy.id", target = "createdById")
    @Mapping(source = "examMechanic.id", target = "examMechanicId")
    @Mapping(source = "examMechanic.name", target = "examMechanicName")
    @Mapping(source = "examMechanic.criteria", target = "examMechanicCriteria")
    TaskResponse toResponse(Task task);

    TaskItemResponse toResponse(TaskItem item);

    TaskItem toEntity(TaskItemRequest request);

    default TaskSummaryResponse toSummary(Task task) {
        if (task == null) {
            return null;
        }
        return TaskSummaryResponse.builder()
                .id(task.getId())
                .publicId(task.getPublicId())
                .name(task.getName())
                .previewText(task.getPreviewText())
                .isMixed(task.getIsMixed())
                .levels(task.getLevels())
                .examType(task.getExamType())
                .mechanic(task.getMechanic())
                .topics(mapTopics(task.getTopics()))
                .taskTypes(mapTaskTypes(task.getTaskTypes()))
                .itemCount(task.getItems() == null ? 0 : task.getItems().size())
                .createdAt(task.getCreatedAt())
                .createdById(task.getCreatedBy() == null ? null : task.getCreatedBy().getId())
                .isPrimary(task.getIsPrimary())
                .parentTaskId(task.getParentTask() == null ? null : task.getParentTask().getId())
                .examMechanicId(task.getExamMechanic() == null ? null : task.getExamMechanic().getId())
                .examTaskNumber(task.getExamTaskNumber())
                .examMechanicName(task.getExamMechanic() == null ? null : task.getExamMechanic().getName())
                .source(task.getSource())
                .sourceUrl(task.getSourceUrl())
                .build();
    }

    private static java.util.Set<TopicResponse> mapTopics(java.util.Set<com.aitutor.backend.entities.Topic> topics) {
        return topics.stream()
                .map(t -> TopicResponse.builder().id(t.getId()).name(t.getName()).build())
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new));
    }

    private static java.util.Set<TaskTypeResponse> mapTaskTypes(java.util.Set<com.aitutor.backend.entities.TaskType> types) {
        return types.stream()
                .map(tt -> TaskTypeResponse.builder()
                        .id(tt.getId())
                        .name(tt.getName())
                        .description(tt.getDescription())
                        .isActive(tt.getIsActive())
                        .build())
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new));
    }
}
