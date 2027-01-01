package com.aitutor.backend.dto.vocabulary;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Месяц страницы статистики словаря: только ученики с тренировками в этом месяце. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyStatisticsMonthResponse {

    private int year;

    /** Номер месяца: 1–12. */
    private int month;

    /** Ученики с тренировками в месяце, по алфавиту. */
    private List<VocabularyStatisticsStudentResponse> students;
}
