package com.aitutor.backend.enums;

/**
 * Вид тренировки словаря. REVIEW — по наступившему сроку: поддерживает streak и двигает слова
 * по коробкам (vocabulary_progress); PRACTICE — все слова без дат, «освежить в памяти»:
 * ничего не меняет (отложен до своего этапа).
 */
public enum VocabularyAttemptKind {
    REVIEW,
    PRACTICE
}
