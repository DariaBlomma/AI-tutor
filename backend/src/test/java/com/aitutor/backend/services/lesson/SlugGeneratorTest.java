package com.aitutor.backend.services.lesson;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Генерация слага урока из названия: латиница остаётся, кириллица транслитерируется,
 * не-буквы → «-», повторные дефисы схлопываются, длина ограничена.
 */
class SlugGeneratorTest {

    @Test
    void fromTitle_englishTitleSlugifies() {
        assertThat(SlugGenerator.fromTitle("Lesson 1. All Tenses"))
                .isEqualTo("lesson-1-all-tenses");
    }

    @Test
    void fromTitle_russianTitleTransliterates() {
        assertThat(SlugGenerator.fromTitle("Урок 1. Все времена"))
                .isEqualTo("urok-1-vse-vremena");
    }

    @Test
    void fromTitle_slashesAndPunctuationBecomeSingleDash() {
        assertThat(SlugGenerator.fromTitle("Lesson 1 / All Tenses  —  Present Simple"))
                .isEqualTo("lesson-1-all-tenses-present-simple");
    }

    @Test
    void fromTitle_leadingAndTrailingDashesTrimmed() {
        assertThat(SlugGenerator.fromTitle("  Lesson 2  "))
                .isEqualTo("lesson-2");
    }

    @Test
    void fromTitle_lengthCappedAt120() {
        String longTitle = "a".repeat(300);
        assertThat(SlugGenerator.fromTitle(longTitle)).hasSize(120);
    }
}
