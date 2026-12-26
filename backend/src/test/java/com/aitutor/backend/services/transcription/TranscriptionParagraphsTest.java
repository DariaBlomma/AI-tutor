package com.aitutor.backend.services.transcription;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Сборка текста расшифровки: абзацы по паузам между фрагментами, пропуск пустых фрагментов,
 * нормализация текста без таймингов.
 */
class TranscriptionParagraphsTest {

    @Test
    void build_gapAtLeastThreshold_startsNewParagraph() {
        List<TimedText> fragments = List.of(
                new TimedText(0.0, 2.0, "Hello."),
                new TimedText(2.5, 4.0, "My name is Ann."),
                new TimedText(6.0, 8.0, "I am fifteen."));   // пауза ровно 2 с — новый абзац

        String text = TranscriptionParagraphs.build(fragments, TranscriptionParagraphs.PARAGRAPH_GAP_SECONDS);

        assertThat(text).isEqualTo("Hello. My name is Ann.\n\nI am fifteen.");
    }

    @Test
    void build_shortGaps_keepsOneParagraph() {
        List<TimedText> fragments = List.of(
                new TimedText(0.0, 1.9, "One."),
                new TimedText(2.0, 3.0, "Two."),
                new TimedText(3.999, 5.0, "Three."));        // паузы 0,1 с и ~1 с — внутри одного ответа

        String text = TranscriptionParagraphs.build(fragments, TranscriptionParagraphs.PARAGRAPH_GAP_SECONDS);

        assertThat(text).isEqualTo("One. Two. Three.");
    }

    @Test
    void build_interviewPauses_oneParagraphPerAnswer() {
        List<TimedText> fragments = List.of(
                new TimedText(5.0, 12.0, "First answer."),
                new TimedText(25.0, 33.0, "Second answer."),
                new TimedText(46.0, 55.0, "Third answer."));

        String text = TranscriptionParagraphs.build(fragments, TranscriptionParagraphs.PARAGRAPH_GAP_SECONDS);

        assertThat(text).isEqualTo("First answer.\n\nSecond answer.\n\nThird answer.");
    }

    @Test
    void build_skipsBlankFragments_withoutBreakingParagraphs() {
        List<TimedText> fragments = List.of(
                new TimedText(0.0, 1.0, "  "),
                new TimedText(1.0, 2.0, "Real text."),
                new TimedText(2.0, 2.1, null),
                new TimedText(2.2, 3.0, "More."));

        String text = TranscriptionParagraphs.build(fragments, TranscriptionParagraphs.PARAGRAPH_GAP_SECONDS);

        assertThat(text).isEqualTo("Real text. More.");
    }

    @Test
    void build_emptyInput_returnsEmptyString() {
        assertThat(TranscriptionParagraphs.build(List.of(), 2.0)).isEmpty();
        assertThat(TranscriptionParagraphs.build(List.of(new TimedText(0, 1, "  ")), 2.0)).isEmpty();
    }

    @Test
    void build_customGap_isRespected() {
        List<TimedText> fragments = List.of(
                new TimedText(0.0, 1.0, "A."),
                new TimedText(1.5, 2.0, "B."));               // пауза 0,5 с: порог 0,4 — новый абзац

        assertThat(TranscriptionParagraphs.build(fragments, 0.4)).isEqualTo("A.\n\nB.");
        assertThat(TranscriptionParagraphs.build(fragments, 1.0)).isEqualTo("A. B.");
    }

    @Test
    void normalize_trimsAndUnifiesLineBreaks() {
        assertThat(TranscriptionParagraphs.normalize("  Hello\r\nWorld  ")).isEqualTo("Hello\nWorld");
        assertThat(TranscriptionParagraphs.normalize("   ")).isEmpty();
        assertThat(TranscriptionParagraphs.normalize(null)).isEmpty();
    }
}
