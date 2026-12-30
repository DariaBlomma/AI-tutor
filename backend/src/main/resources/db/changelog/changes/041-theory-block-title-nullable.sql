-- liquibase formatted sql

--changeset aitutor:041-theory-block-title-nullable
--comment: Название блока теории больше не используется в UI (блок = картинка + описание):
-- колонка остаётся в БД как nullable-история, новые блоки создаются без названия.

ALTER TABLE theory_blocks ALTER COLUMN title DROP NOT NULL;

--rollback ALTER TABLE theory_blocks ALTER COLUMN title SET NOT NULL;
