package com.aitutor.backend.dto.task;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TaskItemResponse {
    private Long id;
    private String prompt;
    private String correctAnswer;
    private String data;
    private Integer position;
}