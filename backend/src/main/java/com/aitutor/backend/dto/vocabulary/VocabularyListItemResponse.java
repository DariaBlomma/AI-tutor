package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/** Строка списка словарей (GET /vocabularies). */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyListItemResponse {

    private Long id;

    private String title;

    private VocabularyScope scope;

    /** Вид словаря (новые слова / произношение) — признак кнопки проверки в строке. */
    private VocabularyMode mode;

    private Long courseId;

    private String courseName;

    /** null — словарь без урока. */
    private Long lessonId;

    private String lessonTitle;

    /** Автор словаря: фронт решает по нему, показывать ли правку (админ может любой). */
    private Long createdById;

    private long wordCount;

    /** Ученики учителя, которым словарь назначен (админу считаем всех назначенных); у индивидуального — ровно один. */
    private List<StudentBriefResponse> students;

    /** Свои ученики (админу — все), чьи попытки ждут проверки («Произношение») — признак кнопки проверки. */
    private List<Long> pendingReviewStudentIds;
}
