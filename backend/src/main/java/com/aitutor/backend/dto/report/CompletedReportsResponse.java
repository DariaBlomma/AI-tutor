package com.aitutor.backend.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Сводный отчёт по ВЫПОЛНЕННЫМ заданиям (вкладка «Завершено» → «Обычные задания»).
 * Бэкенд отдаёт уже агрегированную структуру: месяцы (от новых к старым),
 * внутри месяца — строки заданий с попытками. Пагинации нет — данные за период целиком.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompletedReportsResponse {

    /** Месяцы с данными, от новых к старым. */
    private List<MonthReport> months;
}
