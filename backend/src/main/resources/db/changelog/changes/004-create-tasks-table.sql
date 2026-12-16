-- liquibase formatted sql

--changeset aitutor:004-create-tasks-table
--comment: Контейнер задания (то, что назначается ученику) + экзаменационная модель.
-- context - общий контекст задания (JSON строго фиксирован, см. README «Формат контента заданий»):
--   {"type": "TEXT",  "title": "...", "text": "..."}  — текст для чтения (TFNS/MATCHING)
--   {"type": "AUDIO", "title": "...", "url": "..."}   — аудио-материал
-- Пустой NULL = задание без общего материала (например, чистый word formation).

-- Отдельная последовательность для публичного id: выдаёт минимальные подряд идущие числа
-- (1, 2, 3, ...), значение берётся приложением ДО INSERT.
CREATE SEQUENCE task_public_id_seq;

CREATE TABLE tasks (
    id                  BIGSERIAL PRIMARY KEY,
    public_id           VARCHAR(20) NOT NULL UNIQUE,      -- публичный id для UI и поиска (TSK-1)
    name                VARCHAR(200),                     -- nullable: пусто = в UI показывается publicId
    preview_text        TEXT,                             -- превью для списка банка заданий
    instruction         VARCHAR(1000),                    -- необязательная инструкция «что нужно сделать»
    deleted_at          TIMESTAMP WITH TIME ZONE,         -- мягкое удаление
    is_mixed            BOOLEAN DEFAULT FALSE,
    context             JSONB,

    -- Экзаменационная модель
    exam_type           VARCHAR(30) NOT NULL DEFAULT 'NONE',  -- NONE/EGE/OGE (NONE = обычное задание)
    mechanic            VARCHAR(30) NOT NULL DEFAULT 'GAP_FILL',
    is_primary          BOOLEAN NOT NULL DEFAULT TRUE,    -- задание является первичным
    parent_task_id      BIGINT,                           -- ссылка на родительское задание
    exam_mechanic_id    BIGINT,                           -- FK на конкретную версию экзамен-механики
    exam_task_number    VARCHAR(16),                      -- снимок параметров механики
    scoring_model       VARCHAR(40),
    format_version      INTEGER,

    created_by          BIGINT NOT NULL,                  -- ID учителя
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_task_teacher        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_tasks_parent        FOREIGN KEY (parent_task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    CONSTRAINT fk_tasks_exam_mechanic FOREIGN KEY (exam_mechanic_id) REFERENCES exam_mechanics(id),

    CONSTRAINT chk_tasks_exam_type    CHECK (exam_type IN ('NONE', 'EGE', 'OGE')),
    CONSTRAINT chk_tasks_mechanic     CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'))
);

-- Индексы
CREATE INDEX idx_tasks_exam_type ON tasks (exam_type);
CREATE INDEX idx_tasks_parent ON tasks (parent_task_id);
CREATE INDEX idx_tasks_exam_mechanic ON tasks (exam_mechanic_id);
CREATE INDEX idx_tasks_is_primary ON tasks (is_primary);

--rollback DROP INDEX IF EXISTS idx_tasks_is_primary;
--rollback DROP INDEX IF EXISTS idx_tasks_exam_mechanic;
--rollback DROP INDEX IF EXISTS idx_tasks_parent;
--rollback DROP INDEX IF EXISTS idx_tasks_exam_type;
--rollback DROP TABLE IF EXISTS tasks;
--rollback DROP SEQUENCE IF EXISTS task_public_id_seq;