package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import com.aitutor.backend.enums.VocabularyScope;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** История и статистика словаря по ученикам (GET /vocabularies/{id}/statistics). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyStatisticsResponse {

    private Long id;

    private String title;

    private VocabularyScope scope;

    private String courseName;

    /** null — словарь без урока. */
    private String lessonTitle;

    private long wordCount;

    /** Ученики запрашивающего учителя с историей тренировок (админу — все), по алфавиту; опции фильтра. */
    private List<StudentBriefResponse> students;

    /** Месяцы с завершёнными тренировками, от новых к старым. */
    private List<VocabularyStatisticsMonthResponse> months;
}
