package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.exammechanic.ExamMechanicDropdownItem;
import com.aitutor.backend.dto.exammechanic.ExamMechanicResponse;
import com.aitutor.backend.dto.exammechanic.ExamMechanicSummaryResponse;
import com.aitutor.backend.entities.ExamMechanic;
import org.springframework.stereotype.Component;

import java.util.List;

/** Маппинг сущности экзамен-механики в DTO (полная карточка / лёгкая карточка / drop-down). */
@Component
public class ExamMechanicMapper {

    public ExamMechanicResponse toResponse(ExamMechanic m) {
        return ExamMechanicResponse.builder()
                .id(m.getId())
                .mechanicKey(m.getMechanicKey())
                .examType(m.getExamType())
                .examYear(m.getExamYear())
                .examTaskNumber(m.getExamTaskNumber())
                .name(m.getName())
                .mechanic(m.getMechanic())
                .formatVersion(m.getFormatVersion())
                .scoringModel(m.getScoringModel())
                .formatRules(m.getFormatRules())
                .scoring(m.getScoring())
                .criteria(m.getCriteria())
                .validFromYear(m.getValidFromYear())
                .validToYear(m.getValidToYear())
                .status(m.getStatus())
                .createdAt(m.getCreatedAt())
                .updatedAt(m.getUpdatedAt())
                .build();
    }

    public ExamMechanicSummaryResponse toSummary(ExamMechanic m) {
        return ExamMechanicSummaryResponse.builder()
                .id(m.getId())
                .mechanicKey(m.getMechanicKey())
                .examType(m.getExamType())
                .examYear(m.getExamYear())
                .examTaskNumber(m.getExamTaskNumber())
                .name(m.getName())
                .mechanic(m.getMechanic())
                .formatVersion(m.getFormatVersion())
                .scoringModel(m.getScoringModel())
                .status(m.getStatus())
                .validFromYear(m.getValidFromYear())
                .validToYear(m.getValidToYear())
                .build();
    }

    public ExamMechanicDropdownItem toDropdownItem(ExamMechanic m) {
        return ExamMechanicDropdownItem.builder()
                .id(m.getId())
                .mechanicKey(m.getMechanicKey())
                .name(m.getName())
                .examTaskNumber(m.getExamTaskNumber())
                .formatVersion(m.getFormatVersion())
                .mechanic(m.getMechanic())
                .formatRules(m.getFormatRules())
                .scoring(m.getScoring())
                .criteria(m.getCriteria())
                .build();
    }

    public List<ExamMechanicSummaryResponse> toSummaryList(List<ExamMechanic> mechanics) {
        return mechanics.stream().map(this::toSummary).toList();
    }

    public List<ExamMechanicDropdownItem> toDropdownList(List<ExamMechanic> mechanics) {
        return mechanics.stream().map(this::toDropdownItem).toList();
    }
}
