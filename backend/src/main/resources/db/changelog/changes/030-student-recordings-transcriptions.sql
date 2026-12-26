-- liquibase formatted sql

--changeset aitutor:030-student-recordings-transcriptions
--comment: Запись устного ответа ученика при сдаче на проверку и её автоматическая расшифровка.
-- Запись — строка audio_files с entity_type = 'student_work' и entity_id = work_id (колонки заложены
-- в 018); расчистка записей проверенных работ отмечается в student_work.recording_purged_at.

ALTER TABLE audio_files ADD COLUMN duration_seconds INTEGER;   -- длительность записи ученика, секунд

-- Поиск записи работы (форма проверки, отчёты, права прослушивания).
CREATE INDEX idx_audio_files_entity ON audio_files (entity_type, entity_id);

-- Одна запись на работу ученика: повторная сдача с аудио не создаёт вторую строку.
CREATE UNIQUE INDEX uq_audio_files_student_work ON audio_files (entity_id) WHERE entity_type = 'student_work';

-- Когда ежемесячная очистка удалила запись; NULL — записи не было или она ещё хранится.
ALTER TABLE student_work ADD COLUMN recording_purged_at TIMESTAMP WITH TIME ZONE;

CREATE TABLE audio_transcriptions (
    id              BIGSERIAL PRIMARY KEY,
    audio_file_id   BIGINT NOT NULL UNIQUE,
    status          VARCHAR(20) NOT NULL
                        CHECK (status IN ('PENDING', 'IN_PROGRESS', 'READY', 'FAILED')),
    text            TEXT,                           -- распознанный текст, абзацы через пустую строку
    provider        VARCHAR(40),                    -- провайдер последней попытки
    model           VARCHAR(80),                    -- модель последней попытки
    error_message   TEXT,                           -- причина последнего сбоя (коротко, без секретов)
    attempts        INTEGER NOT NULL DEFAULT 0,     -- число неудачных попыток
    next_attempt_at TIMESTAMP WITH TIME ZONE,       -- когда задачу снова можно брать исполнителю
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at      TIMESTAMP WITH TIME ZONE,       -- старт текущей попытки (для поиска зависших)
    finished_at     TIMESTAMP WITH TIME ZONE,       -- момент READY / окончательного FAILED

    CONSTRAINT fk_audio_transcriptions_file FOREIGN KEY (audio_file_id) REFERENCES audio_files(id) ON DELETE CASCADE
);

-- Очередь: выбор задач, готовых к запуску (PENDING с наступившим временем).
CREATE INDEX idx_audio_transcriptions_due ON audio_transcriptions (status, next_attempt_at);

--rollback DROP TABLE IF EXISTS audio_transcriptions;
--rollback ALTER TABLE student_work DROP COLUMN IF EXISTS recording_purged_at;
--rollback DROP INDEX IF EXISTS uq_audio_files_student_work;
--rollback DROP INDEX IF EXISTS idx_audio_files_entity;
--rollback ALTER TABLE audio_files DROP COLUMN IF EXISTS duration_seconds;
