package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyScope;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Строка списка словарей ученика (GET /student/vocabularies): словарь, число слов и streak. */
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

    /** Дни подряд с тренировкой по сроку; 0 — по сроку ещё не занимался. */
    private int streak;
}
