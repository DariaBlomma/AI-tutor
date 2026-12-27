-- liquibase formatted sql

--changeset aitutor:032-create-lesson-levels-table
--comment: Уровни CEFR урока — множественные (связующая таблица, копия паттерна task_levels из миграции 016).
-- Значения совпадают с enum CefrLevel на бэкенде.
CREATE TABLE lesson_levels (
    lesson_id BIGINT NOT NULL,
    level     VARCHAR(4) NOT NULL,

    PRIMARY KEY (lesson_id, level),

    CONSTRAINT fk_ll_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
    CONSTRAINT chk_ll_level CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1'))
);

--rollback DROP TABLE IF EXISTS lesson_levels;
