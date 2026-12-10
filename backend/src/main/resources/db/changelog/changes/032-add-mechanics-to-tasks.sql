-- liquibase formatted sql

-- changeset aitutor:032-add-mechanics-to-tasks
-- Comment(s): Перенос mechanic с уровня TaskItem на уровень Task.
-- Столбец nullable — обратная совместимость с существующими данными.
-- TaskMechanics: WORD_FORMATION, GAP_FILL, TFNS, MATCHING.
ALTER TABLE tasks ADD COLUMN mechanics VARCHAR(30);

ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanics CHECK (mechanics IS NULL OR mechanics IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));

-- rollback ALTER TABLE tasks DROP CONSTRAINT chk_tasks_mechanics;
-- rollback ALTER TABLE tasks DROP COLUMN mechanics;
