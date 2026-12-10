package com.aitutor.backend.dto.exammechanic;

import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanics;
import lombok.*;

/** Лёгкая карточка версии экзамен-механики для списка в каталоге (admin). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamMechanicSummaryResponse {

    private Long id;
    private String mechanicKey;
    private ExamType examType;
    private Integer examYear;
    private String examTaskNumber;
    private String name;
    private TaskMechanics baseItemType;
    private Integer formatVersion;
    private String scoringModel;
    private ExamMechanicStatus status;
    private Integer validFromYear;
    private Integer validToYear;
}
