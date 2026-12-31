-- liquibase formatted sql

--changeset aitutor:044-task-source
--comment: Источник задания (откуда задание): ФИПИ / Решу ЕГЭ / Наш сайт / свой вариант.
-- source    NOT NULL DEFAULT 'OUR_SITE': фиксированные варианты хранят код (FIPI / RESHU_EGE / OUR_SITE),
--           «свой вариант» — свободный текст имени источника. NOT NULL + DEFAULT — все существующие
--           задания сразу считаются «Наш сайт».
-- source_url — ссылка на источник: только для «своего» варианта (у фиксированных ссылка
--           каноническая и живёт в константах фронта), для них NULL.

ALTER TABLE tasks ADD COLUMN source VARCHAR(255) NOT NULL DEFAULT 'OUR_SITE';
ALTER TABLE tasks ADD COLUMN source_url VARCHAR(1024);

CREATE INDEX idx_tasks_source ON tasks (source);

--rollback DROP INDEX IF EXISTS idx_tasks_source;
--rollback ALTER TABLE tasks DROP COLUMN IF EXISTS source_url;
--rollback ALTER TABLE tasks DROP COLUMN IF EXISTS source;
