package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Строка ученика месяца: итоги считаются по всему словарю и одинаковы в каждом месяце. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyStatisticsStudentResponse {

    private StudentBriefResponse student;

    /** Эффективный streak (с разрывом — 0), как в списке ученика. */
    private int streak;

    /** Выучено слов (Box 5) из общего числа словаря. */
    private long learnedWords;

    /** Σ правильных / Σ слов завершённых с итогом попыток; null — таких нет («Произношение» до проверки). */
    private Integer accuracyPercent;

    /** Тренировки месяца, от новых к старым. */
    private List<VocabularyStatisticsAttemptResponse> attempts;
}
