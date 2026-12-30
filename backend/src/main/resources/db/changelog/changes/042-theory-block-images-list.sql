-- liquibase formatted sql

--changeset aitutor:042-theory-block-images-list
--comment: Блок теории вмещает несколько картинок: images JSONB (массив URL по порядку).
-- Одиночный image_url переносится в images и удаляется.

ALTER TABLE theory_blocks ADD COLUMN images JSONB;
UPDATE theory_blocks SET images = CASE WHEN image_url IS NOT NULL AND image_url <> ''
    THEN JSONB_BUILD_ARRAY(image_url) ELSE '[]'::jsonb END;
ALTER TABLE theory_blocks DROP COLUMN image_url;

--rollback ALTER TABLE theory_blocks ADD COLUMN image_url VARCHAR(500);
--rollback UPDATE theory_blocks SET image_url = (SELECT value FROM JSONB_ARRAY_ELEMENTS_TEXT(images) LIMIT 1);
--rollback ALTER TABLE theory_blocks DROP COLUMN IF EXISTS images;
