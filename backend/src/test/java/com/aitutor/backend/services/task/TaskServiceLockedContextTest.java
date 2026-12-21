package com.aitutor.backend.services.task;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Контекст заблокированного (назначенного/решённого) задания: менять можно только расшифровку
 * записи (tasks.context.transcript), остальные поля контекста должны совпасть.
 */
class TaskServiceLockedContextTest {

    private static final String STORED =
            "{\"type\":\"AUDIO\",\"audioUrl\":\"https://a.mp3\",\"transcript\":\"old\"}";

    @Test
    void transcriptChange_isAllowed() {
        assertThat(TaskService.sameContext(STORED,
                "{\"type\":\"AUDIO\",\"audioUrl\":\"https://a.mp3\",\"transcript\":\"<p>new</p>\"}")).isTrue();
    }

    @Test
    void transcriptAdded_isAllowed() {
        // У старых данных расшифровки может не быть — её появление тоже правка только этого поля.
        assertThat(TaskService.sameContext(
                "{\"type\":\"AUDIO\",\"audioUrl\":\"https://a.mp3\"}",
                "{\"type\":\"AUDIO\",\"audioUrl\":\"https://a.mp3\",\"transcript\":\"new\"}")).isTrue();
    }

    @Test
    void keyOrderAndSpaces_doNotMatter() {
        assertThat(TaskService.sameContext(STORED,
                "{ \"transcript\": \"x\", \"audioUrl\" : \"https://a.mp3\", \"type\": \"AUDIO\" }")).isTrue();
    }

    @Test
    void audioUrlChange_isRejected() {
        assertThat(TaskService.sameContext(STORED,
                "{\"type\":\"AUDIO\",\"audioUrl\":\"https://b.mp3\",\"transcript\":\"new\"}")).isFalse();
    }

    @Test
    void typeChange_isRejected() {
        assertThat(TaskService.sameContext(STORED,
                "{\"type\":\"TEXT\",\"audioUrl\":\"https://a.mp3\",\"transcript\":\"new\"}")).isFalse();
    }

    @Test
    void otherFieldAdded_isRejected() {
        assertThat(TaskService.sameContext(STORED,
                "{\"type\":\"AUDIO\",\"audioUrl\":\"https://a.mp3\",\"transcript\":\"new\",\"title\":\"T\"}"))
                .isFalse();
    }

    @Test
    void otherFieldRemoved_isRejected() {
        assertThat(TaskService.sameContext(STORED, "{\"type\":\"AUDIO\",\"transcript\":\"new\"}")).isFalse();
    }

    @Test
    void emptyAndNullContexts_areEquivalent() {
        assertThat(TaskService.sameContext(null, "")).isTrue();
        assertThat(TaskService.sameContext(null, "{\"transcript\":\"x\"}")).isFalse();
        assertThat(TaskService.sameContext("   ", "  ")).isTrue();
    }

    @Test
    void invalidJson_isNotEqual() {
        // Одинаковый текст проходит и без разбора; любой другой битый JSON — изменение.
        assertThat(TaskService.sameContext("not json", "not json")).isTrue();
        assertThat(TaskService.sameContext("not json", "{\"type\":\"AUDIO\"}")).isFalse();
    }
}
