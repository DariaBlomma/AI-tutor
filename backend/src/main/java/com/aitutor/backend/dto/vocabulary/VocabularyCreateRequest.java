package com.aitutor.backend.dto.vocabulary;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Сохранение словариков со страницы урока: одно сохранение учителя может создать два словаря —
 * «Новые слова» и «Произношение» (mode NEW_WORDS / PRONUNCIATION, отдельные словари).
 * Каждый становится индивидуальным словарём выбранного ученика с курсом и уроком страницы.
 * Значения списков — уже разбитые по строкам чистые тексты без разметки.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VocabularyCreateRequest {

    @NotNull(message = "Урок не указан")
    private Long lessonId;

    @NotNull(message = "Выберите ученика")
    private Long studentId;

    /** Строки блока «Новые слова» (каждая строка textarea — элемент списка). */
    private List<@NotBlank(message = "Пустые строки не сохраняются") String> newWords;

    /** Строки блока «Произношение». */
    private List<@NotBlank(message = "Пустые строки не сохраняются") String> pronunciations;
}
