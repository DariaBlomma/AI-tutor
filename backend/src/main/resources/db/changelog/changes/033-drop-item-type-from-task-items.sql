-- liquibase formatted sql

-- changeset aitutor:033-drop-item-type-from-task-items
-- Comment: Удаление столбца item_type из task_items.
-- Механика пункта теперь определяется через mechanics на уровне Task.
-- Столбец item_type больше не используется сущностями, DTO или сервисами.
ALTER TABLE task_items DROP COLUMN item_type;

-- rollback ALTER TABLE task_items ADD COLUMN item_type VARCHAR(30) NOT NULL DEFAULT 'WORD_FORMATION';
