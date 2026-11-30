-- liquibase formatted sql

-- changeset aitutor:028-em-base-item-type-choice-sequence
-- Comment(s): Новый формат пункта CHOICE_SEQUENCE (OGE Listening #1) — выбор одного из вариантов
-- на каждый вопрос, ответ — последовательность цифр. Добавляем значение в CHECK каталога механик.
ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_base_item_type;
ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL
    OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'CHOICE_SEQUENCE'));

-- rollback ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_base_item_type;
-- rollback ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));
