-- liquibase formatted sql

--changeset aitutor:039-add-theory-block-image
--comment: Блок теории получает картинку (обязательную в форме), текст описания становится необязательным.

ALTER TABLE theory_blocks ADD COLUMN image_url VARCHAR(500);
ALTER TABLE theory_blocks ALTER COLUMN text DROP NOT NULL;

--rollback ALTER TABLE theory_blocks ALTER COLUMN text SET NOT NULL;
--rollback ALTER TABLE theory_blocks DROP COLUMN IF EXISTS image_url;
