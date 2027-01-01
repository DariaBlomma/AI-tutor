package com.aitutor.backend.enums;

/**
 * Для кого словарь. SHARED — общий: виден всем учителям и назначается любому числу учеников;
 * INDIVIDUAL — ровно один ученик, виден только автору. Не зависит от {@link VocabularyMode}.
 */
public enum VocabularyScope {
    SHARED,
    INDIVIDUAL
}
