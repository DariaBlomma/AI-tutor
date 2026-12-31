package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyScope;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Строка списка словарей ученика (GET /student/vocabularies): словарь, число слов, streak и состояние
 * кнопки «Пройти»: незаконченная попытка (продолжить) или число слов с наступившим сроком.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentVocabularyListItemResponse {

    private Long id;

    private String title;

    private VocabularyScope scope;

    private Long courseId;

    private String courseName;

    /** null — словарь без урока. */
    private Long lessonId;

    private String lessonTitle;

    private long wordCount;

    /** Дни подряд с тренировкой по сроку (с разрывом — 0). */
    private int streak;

    /** Слова с наступившим сроком: 0 — на сегодня всё, следующее повторение завтра. */
    private long dueWordsCount;

    /** Незаконченная попытка — её и продолжаем; null — незаконченной нет. */
    private Long activeAttemptId;
}
