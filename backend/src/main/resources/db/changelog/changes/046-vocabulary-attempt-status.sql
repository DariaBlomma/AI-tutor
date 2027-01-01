-- liquibase formatted sql

--changeset aitutor:046-vocabulary-attempt-status
--comment: Статус попытки словаря — те же значения, что у работы ученика: IN_PROGRESS (ученик проходит,
-- ответы сохраняются по ходу и попытку можно продолжить), PENDING_REVIEW («Произношение»: записи сданы,
-- ждёт отметок учителя), COMPLETED. is_correct у ответа становится nullable: NULL — правильность
-- неизвестна до проверки учителя. reviewed_at / reviewed_by — когда и кто поставил отметки
-- (заполняется на этапе проверки учителя).

ALTER TABLE vocabulary_attempts
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN reviewed_by BIGINT,
    ADD CONSTRAINT chk_vocabulary_attempts_status CHECK (status IN ('IN_PROGRESS', 'PENDING_REVIEW', 'COMPLETED')),
    ADD CONSTRAINT fk_vocabulary_attempts_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE RESTRICT;

ALTER TABLE vocabulary_attempt_words ALTER COLUMN is_correct DROP NOT NULL;

-- Откат лучшими усилиями: SET NOT NULL не пройдёт, пока есть ответы с NULL (не проверенные учителем).
--rollback ALTER TABLE vocabulary_attempt_words ALTER COLUMN is_correct SET NOT NULL;
--rollback ALTER TABLE vocabulary_attempts DROP CONSTRAINT IF EXISTS fk_vocabulary_attempts_reviewer;
--rollback ALTER TABLE vocabulary_attempts DROP CONSTRAINT IF EXISTS chk_vocabulary_attempts_status;
--rollback ALTER TABLE vocabulary_attempts DROP COLUMN IF EXISTS reviewed_by;
--rollback ALTER TABLE vocabulary_attempts DROP COLUMN IF EXISTS reviewed_at;
--rollback ALTER TABLE vocabulary_attempts DROP COLUMN IF EXISTS status;
