-- liquibase formatted sql

--changeset aitutor:013-create-task-types-table
--comment: Справочник типов заданий (многие ко многим через task_task_types)
CREATE TABLE task_types (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    description     TEXT,
    instruction     VARCHAR(1000),        -- необязательная базовая инструкция для типа задания
    is_active       BOOLEAN DEFAULT TRUE,
    deleted_at      TIMESTAMP WITH TIME ZONE
);

-- Частичный уникальный индекс: имя уникально только среди неудалённых типов (soft-delete)
CREATE UNIQUE INDEX uq_task_types_name_active ON task_types (lower(name)) WHERE deleted_at IS NULL;

--rollback DROP INDEX IF EXISTS uq_task_types_name_active;
--rollback DROP TABLE IF EXISTS task_types;