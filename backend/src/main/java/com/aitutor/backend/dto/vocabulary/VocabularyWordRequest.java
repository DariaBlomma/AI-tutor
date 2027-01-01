package com.aitutor.backend.dto.vocabulary;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Строка словаря в теле создания/обновления: все три поля обязательны; id — правка существующей строки. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VocabularyWordRequest {

    /** null — новая строка; иначе — правка существующей записи словаря. */
    private Long id;

    @NotBlank(message = "Заполните слово")
    private String word;

    @NotBlank(message = "Заполните транскрипцию")
    private String transcription;

    @NotBlank(message = "Заполните перевод")
    private String translation;
}
