package com.aitutor.backend.helpers;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class AudioFileUrlsTest {

    private static final UUID PUBLIC_ID = UUID.fromString("3f2c9a1e-5a3b-4c7d-9e1f-2b3c4d5e6f70");

    @Test
    void url_isCanonicalAndRelative() {
        assertThat(AudioFileUrls.url(PUBLIC_ID)).isEqualTo("/audio/files/3f2c9a1e-5a3b-4c7d-9e1f-2b3c4d5e6f70");
    }

    @Test
    void serverUrl_isRecognized() {
        assertThat(AudioFileUrls.isServerAudioUrl(AudioFileUrls.url(PUBLIC_ID))).isTrue();
        assertThat(AudioFileUrls.isServerAudioUrl("https://drive.google.com/uc?export=download&id=abc")).isFalse();
        assertThat(AudioFileUrls.isServerAudioUrl("https://example.com/audio.mp3")).isFalse();
        assertThat(AudioFileUrls.isServerAudioUrl(null)).isFalse();
        assertThat(AudioFileUrls.isServerAudioUrl("/api/audio/files/" + PUBLIC_ID)).as("с context-path /api — не канонический").isFalse();
    }

    @Test
    void publicId_isExtractedFromCanonicalUrl() {
        assertThat(AudioFileUrls.extractPublicId(AudioFileUrls.url(PUBLIC_ID))).isEqualTo(PUBLIC_ID);
        assertThat(AudioFileUrls.extractPublicId(" " + AudioFileUrls.url(PUBLIC_ID) + " ")).isEqualTo(PUBLIC_ID);
    }

    @Test
    void extractPublicId_rejectsForeignAndMalformedUrls() {
        assertThat(AudioFileUrls.extractPublicId("https://drive.google.com/uc?id=abc")).isNull();
        assertThat(AudioFileUrls.extractPublicId("/audio/files/not-a-uuid")).isNull();
        assertThat(AudioFileUrls.extractPublicId("/audio/files/" + PUBLIC_ID + "/extra")).isNull();
        assertThat(AudioFileUrls.extractPublicId("/audio/files/../../etc/passwd")).isNull();
        assertThat(AudioFileUrls.extractPublicId(null)).isNull();
    }

    @Test
    void extractPublicId_handlesEncodedAndEmptyInput() {
        assertThat(AudioFileUrls.extractPublicId("/audio/files/%2e%2e%2f")).isNull();
        assertThat(AudioFileUrls.extractPublicId("")).isNull();
        assertThat(AudioFileUrls.extractPublicId("   ")).isNull();
    }
}
