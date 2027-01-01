package com.aitutor.backend.dto.vocabulary;

import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Тело создания и обновления словаря. Курс обязателен, если не передан урок (тогда курс берётся
 * из урока); переданный курс должен совпадать с курсом урока. Ученики: для INDIVIDUAL — ровно
 * один, для SHARED — сколько угодно (проверяет сервис).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class VocabularySaveRequest {

    /** Пустое — автотитул «New words | дд.ММ.гггг» / «Pronunciation | дд.ММ.гггг». */
    @Size(max = 300, message = "Название словаря — не длиннее 300 символов")
    private String title;

    @NotNull(message = "Выберите тип словаря")
    private VocabularyScope scope;

    @NotNull(message = "Выберите вид словаря")
    private VocabularyMode mode;

    private Long courseId;

    private Long lessonId;

    private List<Long> studentIds;

    @NotEmpty(message = "Добавьте хотя бы одну строку")
    @Valid
    private List<VocabularyWordRequest> words;
}
