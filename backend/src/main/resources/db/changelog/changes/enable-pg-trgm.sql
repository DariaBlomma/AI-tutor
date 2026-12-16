-- liquibase formatted sql

--changeset aitutor:enable-pg-trgm
--comment: Расширение для поиска по подстроке (trigrams). Нужно для idx_task_items_prompt_trgm.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

--rollback DROP EXTENSION IF EXISTS pg_trgm;