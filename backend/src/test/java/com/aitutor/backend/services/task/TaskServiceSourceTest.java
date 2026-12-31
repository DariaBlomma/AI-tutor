package com.aitutor.backend.services.task;

import com.aitutor.backend.enums.TaskSource;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Источник задания (миграция 044, TaskService#resolveSource): пусто/null = OUR_SITE,
 * фиксированный код хранится без ссылки, «свой вариант» — имя с обязательной http(s) ссылкой.
 */
class TaskServiceSourceTest {

    @Test
    void emptyAndNull_fallBackToOurSite() {
        assertThat(TaskService.resolveSource(null, null).source()).isEqualTo(TaskSource.OUR_SITE.name());
        assertThat(TaskService.resolveSource("   ", null).source()).isEqualTo(TaskSource.OUR_SITE.name());
        assertThat(TaskService.resolveSource("", "https://a.ru").source()).isEqualTo(TaskSource.OUR_SITE.name());
    }

    @Test
    void fallbackHasNoUrl() {
        assertThat(TaskService.resolveSource(null, null).sourceUrl()).isNull();
    }

    @Test
    void fixedCode_isStoredAsIs_withoutUrl() {
        assertThat(TaskService.resolveSource(TaskSource.FIPI.name(), "https://fipi.ru/").source())
                .isEqualTo(TaskSource.FIPI.name());
        assertThat(TaskService.resolveSource(TaskSource.RESHU_EGE.name(), null).sourceUrl()).isNull();
    }

    @Test
    void custom_isNameWithUrl_bothTrimmed() {
        TaskService.ResolvedSource resolved =
                TaskService.resolveSource("  British Council  ", "  https://learnenglish.britishcouncil.org/  ");
        assertThat(resolved.source()).isEqualTo("British Council");
        assertThat(resolved.sourceUrl()).isEqualTo("https://learnenglish.britishcouncil.org/");
    }

    @Test
    void custom_requiresUrl() {
        assertThatThrownBy(() -> TaskService.resolveSource("British Council", null))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("нужна ссылка");
        assertThatThrownBy(() -> TaskService.resolveSource("British Council", "   "))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void custom_rejectsNonHttpSchemes() {
        assertThatThrownBy(() -> TaskService.resolveSource("British Council", "ftp://example.com/a"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("http");
        // Scheme без authority/host (javascript:) — тоже не ссылка на источник.
        assertThatThrownBy(() -> TaskService.resolveSource("British Council", "javascript:alert(1)"))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void custom_acceptsHttpAndHttps() {
        assertThat(TaskService.resolveSource("Src", "http://example.com/x").sourceUrl()).isEqualTo("http://example.com/x");
        assertThat(TaskService.resolveSource("Src", "https://example.com/x").sourceUrl()).isEqualTo("https://example.com/x");
    }
}
