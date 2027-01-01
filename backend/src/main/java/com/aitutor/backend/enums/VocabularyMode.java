package com.aitutor.backend.enums;

/**
 * Как проходится словарь: «Новые слова» и «Произношение» — два отдельных словаря,
 * строки между ними не сопоставляются. Не зависит от {@link VocabularyScope}.
 */
public enum VocabularyMode {
    NEW_WORDS,
    PRONUNCIATION
}
