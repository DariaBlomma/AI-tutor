package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyAttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

/** Попытка на проверке учителю («Произношение»): слова с записями ученика, непроверенные вперёд. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyReviewAttemptResponse {

    private Long attemptId;

    private Long studentId;

    /** Имя-фамилия ученика (без имён — логин) — заголовок страницы проверки. */
    private String studentName;

    private VocabularyAttemptStatus status;

    private Instant startedAt;

    /** null — попытка ещё не завершена. */
    private Instant completedAt;

    /** null — отметки ещё не подведены. */
    private Integer correctWords;

    private String vocabularyTitle;

    /** Слова в порядке показа ученику; непроверенные — isCorrect null. */
    private List<VocabularyReviewWordResponse> words;
}
