package com.aitutor.backend.helpers;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Определение MIME картинки по magic bytes: только JPEG / PNG / WebP, остальное — null
 * (в том числе GIF и HTML-заглушки).
 */
class ImageMimeDetectorTest {

    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 0, 0, 0, 0, 0, 0, 0};
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
    private static final byte[] WEBP = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P', 0, 0, 0, 0};

    @Test
    void jpegDetected() {
        assertThat(ImageMimeDetector.detectStrict(JPEG)).isEqualTo("image/jpeg");
    }

    @Test
    void pngDetected() {
        assertThat(ImageMimeDetector.detectStrict(PNG)).isEqualTo("image/png");
    }

    @Test
    void webpDetected() {
        assertThat(ImageMimeDetector.detectStrict(WEBP)).isEqualTo("image/webp");
    }

    @ParameterizedTest
    @ValueSource(strings = {"GIF89a;012345678", "<html><body>x</body></html>", "PK\u0003\u0004zipdata"})
    void unsupportedFormat_returnsNull(String content) {
        assertThat(ImageMimeDetector.detectStrict(content.getBytes())).isNull();
    }

    @ParameterizedTest
    @NullAndEmptySource
    void emptyOrShort_returnsNull(byte[] bytes) {
        assertThat(ImageMimeDetector.detectStrict(bytes)).isNull();
    }
}
