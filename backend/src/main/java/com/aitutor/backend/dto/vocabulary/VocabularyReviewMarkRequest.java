package com.aitutor.backend.dto.vocabulary;

import jakarta.validation.constraints.NotNull;

/** Отметка учителя на слове «Произношения»: верно или неверно, правок нет. */
public record VocabularyReviewMarkRequest(
        @NotNull(message = "Не выбрано слово для отметки") Long wordId,
        @NotNull(message = "Выберите верно или неверно") Boolean isCorrect) {
}
