package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyAttemptStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Результат отметки: последний отмеченный слов завершает проверку — статус меняется. */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VocabularyReviewMarkResponse {

    private Long attemptId;

    private VocabularyAttemptStatus status;

    private Boolean isCorrect;

    /** null — проверка ещё не завершена. */
    private Integer correctWords;
}
