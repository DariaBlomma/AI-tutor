-- liquibase formatted sql

--changeset aitutor:005-create-tasks-table
--comment: Контейнер задания (то, что назначается ученику) + пункты + уровни CEFR.
-- context - общий контекст задания (JSON строго фиксирован, см. README «Формат контента заданий»):
--   {"type": "TEXT",  "title": "...", "text": "..."}  — текст для чтения (TFNS/MATCHING)
--   {"type": "AUDIO", "title": "...", "url": "..."}   — аудио-материал
-- Пустой NULL = задание без общего материала (например, чистый word formation).

-- Отдельная последовательность для публичного id: выдаёт минимальные подряд идущие числа
-- (1, 2, 3, ...), значение берётся приложением ДО INSERT.
CREATE SEQUENCE task_public_id_seq;

CREATE TABLE tasks (
    id              BIGSERIAL PRIMARY KEY,
    public_id       VARCHAR(20) NOT NULL UNIQUE,      -- публичный id для UI и поиска (TSK-1)
    name            VARCHAR(200),                     -- nullable: пусто = в UI показывается publicId
    preview_text    TEXT,                             -- превью для списка банка заданий
    instruction     VARCHAR(1000),                    -- необязательная инструкция «что нужно сделать»
    deleted_at      TIMESTAMP WITH TIME ZONE,         -- мягкое удаление
    is_mixed        BOOLEAN DEFAULT FALSE,
    context         JSONB,
    exam_type       VARCHAR(30),                      -- OGE / EGE (nullable)
    created_by      BIGINT NOT NULL,                  -- ID учителя
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_task_teacher       FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT chk_tasks_exam_type   CHECK (exam_type IN ('OGE', 'EGE'))
);

CREATE INDEX idx_tasks_exam_type ON tasks (exam_type);

--rollback DROP INDEX IF EXISTS idx_tasks_exam_type;
--rollback DROP TABLE IF EXISTS tasks;
--rollback DROP SEQUENCE IF EXISTS task_public_id_seq;