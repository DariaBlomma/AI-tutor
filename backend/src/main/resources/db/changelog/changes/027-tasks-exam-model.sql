-- liquibase formatted sql

-- changeset aitutor:027-tasks-exam-model
-- Comment(s): Экзаменационная модель задания + связь «родитель/потомок».
--   is_primary       — задание является первичным (true для всех существующих и обычных заданий).
--   parent_task_id   — ссылка на родительское (primary) задание; потомки удаляются вместе с родителем.
--   exam_mechanic_id — FK на конкретную версию экзамен-механики; удаление используемой механики запрещено.
--   exam_task_number / scoring_model / format_version — снимок параметров механики на момент создания задания.
-- exam_type расширяем до NONE/EGE/OGE (NONE = «обычное» задание): существующие NULL -> NONE,
-- колонка становится NOT NULL DEFAULT 'NONE'.

-- 1) Новые колонки
ALTER TABLE tasks
    ADD COLUMN is_primary BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN parent_task_id BIGINT,
    ADD COLUMN exam_mechanic_id BIGINT,
    ADD COLUMN exam_task_number VARCHAR(16),
    ADD COLUMN scoring_model VARCHAR(40),
    ADD COLUMN format_version INTEGER;

-- 2) Внешние ключи (потомок удаляется вместе с родителем; используемую механику удалить нельзя)
ALTER TABLE tasks
    ADD CONSTRAINT fk_tasks_parent FOREIGN KEY (parent_task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    ADD CONSTRAINT fk_tasks_exam_mechanic FOREIGN KEY (exam_mechanic_id) REFERENCES exam_mechanics(id);

-- 3) exam_type: сначала снять старый CHECK, затем NULL -> NONE, NOT NULL DEFAULT 'NONE', новый CHECK с NONE
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS chk_tasks_exam_type;
UPDATE tasks SET exam_type = 'NONE' WHERE exam_type IS NULL;
ALTER TABLE tasks ALTER COLUMN exam_type SET DEFAULT 'NONE';
ALTER TABLE tasks ALTER COLUMN exam_type SET NOT NULL;
ALTER TABLE tasks ADD CONSTRAINT chk_tasks_exam_type CHECK (exam_type IN ('NONE', 'EGE', 'OGE'));

-- 4) Backfill is_primary (DEFAULT уже проставил true для существующих строк — фиксируем явно)
UPDATE tasks SET is_primary = TRUE WHERE is_primary IS NULL;

-- 5) Индексы
CREATE INDEX idx_tasks_parent ON tasks (parent_task_id);
CREATE INDEX idx_tasks_exam_mechanic ON tasks (exam_mechanic_id);
CREATE INDEX idx_tasks_is_primary ON tasks (is_primary);

-- rollback ALTER TABLE tasks DROP CONSTRAINT IF EXISTS fk_tasks_parent;
-- rollback ALTER TABLE tasks DROP CONSTRAINT IF EXISTS fk_tasks_exam_mechanic;
-- rollback DROP INDEX IF EXISTS idx_tasks_parent;
-- rollback DROP INDEX IF EXISTS idx_tasks_exam_mechanic;
-- rollback DROP INDEX IF EXISTS idx_tasks_is_primary;
-- rollback ALTER TABLE tasks ALTER COLUMN exam_type DROP NOT NULL;
-- rollback ALTER TABLE tasks ALTER COLUMN exam_type DROP DEFAULT;
-- rollback UPDATE tasks SET exam_type = NULL WHERE exam_type = 'NONE';
-- rollback ALTER TABLE tasks DROP CONSTRAINT IF EXISTS chk_tasks_exam_type;
-- rollback ALTER TABLE tasks ADD CONSTRAINT chk_tasks_exam_type CHECK (exam_type IN ('OGE', 'EGE'));
-- rollback ALTER TABLE tasks DROP COLUMN IF EXISTS is_primary;
-- rollback ALTER TABLE tasks DROP COLUMN IF EXISTS parent_task_id;
-- rollback ALTER TABLE tasks DROP COLUMN IF EXISTS exam_mechanic_id;
-- rollback ALTER TABLE tasks DROP COLUMN IF EXISTS exam_task_number;
-- rollback ALTER TABLE tasks DROP COLUMN IF EXISTS scoring_model;
-- rollback ALTER TABLE tasks DROP COLUMN IF EXISTS format_version;
