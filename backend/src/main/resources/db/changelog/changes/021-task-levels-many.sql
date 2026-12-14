-- liquibase formatted sql

--changeset aitutor:021-task-levels-many
--comment: Уровень CEFR — множественный (связующая таблица, аналог task_topics).
-- Значения совпадают с enum CefrLevel на бэкенде.
CREATE TABLE task_levels (
    task_id BIGINT NOT NULL,
    level   VARCHAR(4) NOT NULL,

    PRIMARY KEY (task_id, level),

    CONSTRAINT fk_tl_task  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    CONSTRAINT chk_tl_level CHECK (level IN ('A1', 'A2', 'B1', 'B2', 'C1'))
);

--rollback DROP TABLE IF EXISTS task_levels;