-- liquibase formatted sql

--changeset aitutor:005-create-task-items-table
--comment: Пункты задания. Единая таблица на все форматы (кроме устной/письменной частей).
-- СОГЛАШЕНИЕ ОБ ИСПОЛЬЗОВАНИИ ПОЛЕЙ:
--   prompt         - основной текст вопроса/предложения. Для пропусков "___" отмечает место ответа.
--                    Nullable (для MATCHING = NULL, эталон хранится в data.correctAnswer).
--                    Индексируется — по нему работает поиск по содержимому.
--   correct_answer - эталонный ответ (текстовый). NULL для free-form заданий.
--   data           - JSONB со спецификой формата, ВСЁ остальное хранится здесь (валидируется бэкендом):
--                      WORD_FORMATION : {"base": "HAPPY", "explanation": "..."}
--                      GAP_FILL       : {"options": ["..."], "explanation": "..."}
--                      TFNS           : {"explanation": "..."}
--                      MATCHING       : {"text": "...", "correctAnswer": "...", "explanation": "..."}
--                    Неизвестные поля отклоняются.
--   position       - порядок пункта внутри задания (сортировка учителем).
CREATE TABLE task_items (
    id              BIGSERIAL PRIMARY KEY,
    task_id         BIGINT NOT NULL,
    prompt          TEXT,
    correct_answer  VARCHAR(200),
    data            JSONB,
    position        INT NOT NULL DEFAULT 0,

    CONSTRAINT fk_ti_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);

CREATE INDEX idx_task_items_task_position ON task_items(task_id, position);
CREATE INDEX idx_task_items_prompt_trgm ON task_items USING gin (prompt gin_trgm_ops);

--rollback DROP INDEX IF EXISTS idx_task_items_prompt_trgm;
--rollback DROP INDEX IF EXISTS idx_task_items_task_position;
--rollback DROP TABLE IF EXISTS task_items;