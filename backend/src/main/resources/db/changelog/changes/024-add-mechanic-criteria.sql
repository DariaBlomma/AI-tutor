-- liquibase formatted sql

-- changeset aitutor:024-add-mechanic-criteria
-- Comment(s): Критерии оценки экзамен-механики (HTML из rich-редактора): заранее
-- заведённые тексты оценивания, показываются учителю при просмотре задания/на проверке
-- и ученику в отчёте. Nullable: у механик без критериев (грамматика, аудирование) — NULL.
ALTER TABLE exam_mechanics ADD COLUMN criteria TEXT;

-- Монолог — новая устная механика: CHECK-констрейнты tasks.mechanic и exam_mechanics.mechanic.
-- Значения совпадают с enum TaskMechanic на бэкенде (см. миграцию 019).
ALTER TABLE tasks DROP CONSTRAINT chk_tasks_mechanic;
ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic
    CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW', 'SPEAKING_MONOLOGUE'));

ALTER TABLE exam_mechanics DROP CONSTRAINT chk_em_mechanic;
ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_mechanic
    CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW', 'SPEAKING_MONOLOGUE'));

--rollback ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_mechanic;
--rollback ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_mechanic
--rollback     CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW'));
--rollback ALTER TABLE tasks DROP CONSTRAINT IF EXISTS chk_tasks_mechanic;
--rollback ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic
--rollback     CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW'));
--rollback ALTER TABLE exam_mechanics DROP COLUMN criteria;
