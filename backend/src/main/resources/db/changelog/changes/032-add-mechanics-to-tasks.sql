-- liquibase formatted sql

-- changeset aitutor:032-add-mechanic-to-tasks
-- Comment(s): Перенос mechanic с уровня TaskItem на уровень Task.
-- TaskMechanic: WORD_FORMATION, GAP_FILL, TFNS, MATCHING.
ALTER TABLE tasks ADD COLUMN mechanic VARCHAR(30) NOT NULL DEFAULT 'GAP_FILL';

ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));

-- rollback ALTER TABLE tasks DROP CONSTRAINT chk_tasks_mechanic;
-- rollback ALTER TABLE tasks DROP COLUMN mechanic;