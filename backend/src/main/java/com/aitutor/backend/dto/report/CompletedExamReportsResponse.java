package com.aitutor.backend.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompletedExamReportsResponse {
    /** Месяцы с данными, от новых к старым. */
    private List<ExamMonthReport> months;

    /**
     * Есть ли у ученика выполненные экзаменационные задания вообще (без учёта периода).
     * Нужно фронту для выбора пустого состояния вкладки «Экзамен»:
     * false — «Вы ещё не решали экзаменационные задания», true — «За этот период заданий не было».
     */
    private boolean anyCompletedExamWorks;
}
