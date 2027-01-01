package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Словарь целиком — форма редактирования и страница просмотра (GET /vocabularies/{id}, ответы POST и PUT). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyDetailResponse {

    private Long id;

    private String title;

    private VocabularyScope scope;

    private VocabularyMode mode;

    private Long courseId;

    private String courseName;

    /** null — словарь без урока. */
    private Long lessonId;

    private String lessonTitle;

    /** Автор словаря: фронт решает по нему, показывать ли правку (админ может любой). */
    private Long createdById;

    /** Назначенные ученики; у индивидуального словаря — ровно один. */
    private List<StudentBriefResponse> students;

    /** Строки по порядку sort_order. */
    private List<VocabularyWordResponse> words;
}
