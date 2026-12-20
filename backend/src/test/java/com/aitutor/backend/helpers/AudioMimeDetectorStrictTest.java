package com.aitutor.backend.helpers;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Строгая детекция формата по magic bytes — на ней построена валидация загрузки аудио на сервер. */
class AudioMimeDetectorStrictTest {

    @Test
    void mp3_id3Tag() {
        assertThat(AudioMimeDetector.detectStrict(bytes("49 44 33 04 00 00 00 00 00 00"))).isEqualTo("audio/mpeg");
    }

    @Test
    void mp3_syncWordWithoutTag() {
        assertThat(AudioMimeDetector.detectStrict(bytes("FF FB 90 64 00 00 00 00"))).isEqualTo("audio/mpeg");
    }

    @Test
    void webm_ebmlHeader_browserRecording() {
        // Матрёшка EBML (WebM): 1A 45 DF A3 — так начинается запись MediaRecorder.
        assertThat(AudioMimeDetector.detectStrict(bytes("1A 45 DF A3 9F 42 86 81 01 42 F7 81 01")))
                .isEqualTo("audio/webm");
    }

    @Test
    void m4a_ftypBox() {
        // ftyp-бокс лежит в байтах 4–8, бренд M4A — с пробелом.
        assertThat(AudioMimeDetector.detectStrict(bytes("00 00 00 18 66 74 79 70 4D 34 41 20 00 00 00 00")))
                .isEqualTo("audio/mp4");
    }

    @Test
    void ogg() {
        assertThat(AudioMimeDetector.detectStrict(bytes("4F 67 67 53 00 02 00 00 00 00 00 00")))
                .isEqualTo("audio/ogg");
    }

    @Test
    void wav_isDetected_butCallerDecidesItIsNotAllowed() {
        assertThat(AudioMimeDetector.detectStrict(bytes("52 49 46 46 24 08 00 00 57 41 56 45")))
                .isEqualTo("audio/wav");
    }

    @Test
    void unknownContent_isNull_notMpeg() {
        assertThat(AudioMimeDetector.detectStrict(bytes("25 50 44 46 2D 31 2E 37"))).as("PDF").isNull();
        assertThat(AudioMimeDetector.detectStrict("<!doctype html><html>".getBytes())).as("HTML-заглушка").isNull();
        assertThat(AudioMimeDetector.detectStrict(new byte[]{0x00, 0x01})).as("короче 4 байт").isNull();
        assertThat(AudioMimeDetector.detectStrict(null)).isNull();
    }

    @Test
    void detect_keepsLegacyFallbackForGoogleDriveStream() {
        // Существующий стриминг Google Диска рассчитывает на mp3 по умолчанию — поведение не меняется.
        assertThat(AudioMimeDetector.detect("not audio".getBytes())).isEqualTo("audio/mpeg");
        assertThat(AudioMimeDetector.detect(bytes("1A 45 DF A3"))).isEqualTo("audio/webm");
    }

    private static byte[] bytes(String hex) {
        String[] parts = hex.split(" ");
        byte[] result = new byte[parts.length];
        for (int i = 0; i < parts.length; i++) {
            result[i] = (byte) Integer.parseInt(parts[i], 16);
        }
        return result;
    }
}
