-- liquibase formatted sql

-- changeset aitutor:031-matching-items-rename
-- Comment(s): Переименование колонки content -> data, prompt становится nullable.
ALTER TABLE task_items RENAME COLUMN content TO data;
ALTER TABLE task_items ALTER COLUMN prompt DROP NOT NULL;

-- rollback ALTER TABLE task_items ALTER COLUMN prompt SET NOT NULL;
-- rollback ALTER TABLE task_items RENAME COLUMN data TO content;