package com.aitutor.backend.dto.exammechanic;

import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanics;
import lombok.*;

import java.time.Instant;

/**
 * Полная карточка версии экзамен-механики (ответ admin-CRUD).
 * format_rules/scoring отдаются как JSON-строка (хранение/контракт — как TaskResponse.context).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamMechanicResponse {

    private Long id;
    private String mechanicKey;
    private ExamType examType;
    private Integer examYear;
    private String examTaskNumber;
    private String name;
    private TaskMechanics baseItemType;
    private Integer formatVersion;
    private String scoringModel;
    private String formatRules;
    private String scoring;
    private Integer validFromYear;
    private Integer validToYear;
    private ExamMechanicStatus status;
    private Instant createdAt;
    private Instant updatedAt;
}
