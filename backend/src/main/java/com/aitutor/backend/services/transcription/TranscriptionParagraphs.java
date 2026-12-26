package com.aitutor.backend.services.transcription;

import java.util.ArrayList;
import java.util.List;

/**
 * Сборка итогового текста расшифровки: абзац = речь без длинных пауз. На интервью паузы
 * приходятся на вопросы интервьюера, поэтому абзацы совпадают с ответами ученика.
 */
public final class TranscriptionParagraphs {

    /** Пауза между соседними фрагментами, с которой начинается новый абзац (секунды). */
    public static final double PARAGRAPH_GAP_SECONDS = 2.0;

    private static final String PARAGRAPH_SEPARATOR = "\n\n";

    private TranscriptionParagraphs() {
    }

    /**
     * Склеивает фрагменты в текст с абзацами: соседние фрагменты уходят в один абзац, если пауза
     * между ними короче порога. Пустые фрагменты пропускаются; порядок — как у провайдера.
     */
    public static String build(List<TimedText> fragments, double paragraphGapSeconds) {
        List<String> paragraphs = new ArrayList<>();
        StringBuilder current = null;
        double previousEnd = Double.NaN;
        for (TimedText fragment : fragments) {
            String text = fragment.text() == null ? "" : fragment.text().strip();
            if (text.isEmpty()) {
                continue;
            }
            boolean startsParagraph = current == null
                    || (!Double.isNaN(previousEnd) && fragment.start() - previousEnd >= paragraphGapSeconds);
            if (startsParagraph) {
                if (current != null) {
                    paragraphs.add(current.toString());
                }
                current = new StringBuilder(text);
            } else {
                current.append(' ').append(text);
            }
            previousEnd = fragment.end();
        }
        if (current != null) {
            paragraphs.add(current.toString());
        }
        return String.join(PARAGRAPH_SEPARATOR, paragraphs);
    }

    /** Текст без таймингов: обрезка пробелов и единый вид переносов строк (пустой текст — пустая строка). */
    public static String normalize(String text) {
        if (text == null) {
            return "";
        }
        return text.replace("\r\n", "\n").strip();
    }
}
