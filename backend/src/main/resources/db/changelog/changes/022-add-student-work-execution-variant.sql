-- liquibase formatted sql

--changeset aitutor:022-add-student-work-execution-variant
--comment: Фича «вариант выполнения задания»: student_work.execution_variant (TRAINING / TEST,
-- enum ExecutionVariant). NOT NULL DEFAULT 'TRAINING' — Postgres проставит TRAINING всем
-- существующим строкам, что соответствует поведению до введения фичи.

ALTER TABLE student_work ADD COLUMN execution_variant VARCHAR(20) NOT NULL DEFAULT 'TRAINING';
ALTER TABLE student_work ADD CONSTRAINT chk_work_execution_variant
    CHECK (execution_variant IN ('TRAINING', 'TEST'));

--rollback ALTER TABLE student_work DROP CONSTRAINT IF EXISTS chk_work_execution_variant;
--rollback ALTER TABLE student_work DROP COLUMN IF EXISTS execution_variant;
