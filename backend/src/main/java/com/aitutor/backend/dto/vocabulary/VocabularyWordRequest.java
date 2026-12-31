package com.aitutor.backend.dto.vocabulary;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Строка словаря в теле создания/обновления: все три поля обязательны. */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VocabularyWordRequest {

    @NotBlank(message = "Заполните слово")
    private String word;

    @NotBlank(message = "Заполните транскрипцию")
    private String transcription;

    @NotBlank(message = "Заполните перевод")
    private String translation;
}
