package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import com.aitutor.backend.enums.VocabularyScope;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Строка списка словарей (GET /vocabularies). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyListItemResponse {

    private Long id;

    private String title;

    private VocabularyScope scope;

    private Long courseId;

    private String courseName;

    /** null — словарь без урока. */
    private Long lessonId;

    private String lessonTitle;

    private long wordCount;

    /** Скольким ученикам учителя словарь назначен (админу считаем всех назначенных). */
    private long studentCount;

    /** Единственный ученик индивидуального словаря; у общего — null. */
    private StudentBriefResponse student;
}
