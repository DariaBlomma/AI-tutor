package com.aitutor.backend.enums;

/**
 * Фиксированные источники заданий (миграция 044): их код хранится в tasks.source,
 * ссылка — каноническая и живёт в константах фронта.
 * «Свой вариант» хранится в той же колонке свободным текстом имени источника
 * (с обязательной ссылкой в tasks.source_url) и к этому enum не относится.
 */
public enum TaskSource {

    FIPI,
    RESHU_EGE,
    OUR_SITE;

    /** Код фиксированного источника или null, если source — «свой вариант» (свободный текст). */
    public static TaskSource fromName(String source) {
        if (source == null) {
            return null;
        }
        for (TaskSource value : values()) {
            if (value.name().equals(source)) {
                return value;
            }
        }
        return null;
    }
}
