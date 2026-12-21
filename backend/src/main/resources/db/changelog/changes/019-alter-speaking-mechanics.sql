-- liquibase formatted sql

--changeset aitutor:019-alter-speaking-mechanics
--comment: Устная часть ЕГЭ: механики SPEAKING_QUESTIONS / SPEAKING_INTERVIEW добавлены в CHECK-констрейнты
-- tasks.mechanic и exam_mechanics.mechanic. Значения совпадают с enum TaskMechanic на бэкенде.
-- Закладка под Этап 2 — student_work.difficulty_name (режим сложности назначения HARD / MEDIUM / LIGHT,
-- enum SpeakingDifficulty): nullable, на Этапе 1 не читается и не пишется.

ALTER TABLE tasks DROP CONSTRAINT chk_tasks_mechanic;
ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic
    CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW'));

ALTER TABLE exam_mechanics DROP CONSTRAINT chk_em_mechanic;
ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_mechanic
    CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW'));

ALTER TABLE student_work ADD COLUMN difficulty_name VARCHAR(20);
ALTER TABLE student_work ADD CONSTRAINT chk_work_difficulty
    CHECK (difficulty_name IN ('HARD', 'MEDIUM', 'LIGHT'));

--rollback ALTER TABLE student_work DROP CONSTRAINT IF EXISTS chk_work_difficulty;
--rollback ALTER TABLE student_work DROP COLUMN IF EXISTS difficulty_name;
--rollback ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_mechanic;
--rollback ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_mechanic CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));
--rollback ALTER TABLE tasks DROP CONSTRAINT IF EXISTS chk_tasks_mechanic;
--rollback ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));
