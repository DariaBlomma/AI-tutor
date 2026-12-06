-- liquibase formatted sql

/*
 * ПРАВИЛА ИМЕНОВАНИЯ mechanic_key (см. комментарий в 029-seed-exam-mechanics-2027.sql):
 * Базовый формат: {EXAM}_{SECTION}[_{FORMAT}]
 * 1. {EXAM}: EGE или OGE.
 * 2. {SECTION}: LISTENING, READING, GRAMMAR, WORD_FORMATION, VOCABULARY, WRITING, SPEAKING.
 * 3. {FORMAT}: MATCHING, TFNS, MCQ, GAP_FILL и т.д. — ТОЛЬКО если в секции несколько форматов.
 * Номера заданий (1, 19-24) в ключе НИКОГДА не используются: ФИПИ меняет нумерацию,
 * а ключ остаётся стабильным идентификатором между годами.
 */

-- changeset aitutor:031-matching-items-data
-- Comment(s): Перевод MATCHING на новую структуру пункта data {text, correctAnswer, explanation?}
-- и полное удаление CHOICE_SEQUENCE из модели (enum, валидаторы, сиды, фронтенд).
-- 1) task_items.content -> task_items.data; prompt становится необязательным
--    (для MATCHING = NULL, эталон хранится в data.correctAnswer).
-- 2) Best-effort перенос существующих MATCHING-пунктов из старого content
--    {left_label, right_label, explanation} в data {text, correctAnswer, explanation}
--    (left_label -> text, right_label -> correctAnswer). Без данных эталона — data = NULL
--    и логирование пропуска (dev-база, данные тестовые).
-- 3) exam_mechanics: base_item_type CHOICE_SEQUENCE -> MATCHING; CHECK-констрейнт
--    пересоздаётся без CHOICE_SEQUENCE; format_rules EGE/OGE_LISTENING_MATCHING
--    переводятся на layout "matching" (схема: items.count + answer.type=enum/values/example).
ALTER TABLE task_items RENAME COLUMN content TO data;

ALTER TABLE task_items ALTER COLUMN prompt DROP NOT NULL;

DO $$
DECLARE
    migrated_count INTEGER;
    skipped_count INTEGER;
    cleared_count INTEGER;
BEGIN
    UPDATE task_items
    SET data = jsonb_strip_nulls(jsonb_build_object(
        'text', COALESCE(NULLIF(data->>'left_label', ''), NULLIF(prompt, '')),
        'correctAnswer', NULLIF(data->>'right_label', ''),
        'explanation', NULLIF(data->>'explanation', '')
    ))
    WHERE item_type = 'MATCHING';
    GET DIAGNOSTICS migrated_count = ROW_COUNT;
    RAISE NOTICE 'MATCHING items migrated to data: %', migrated_count;

    -- Пропуски: нет текста или эталона (правой части пары) — data = NULL, фиксируем в логе.
    UPDATE task_items
    SET data = NULL
    WHERE item_type = 'MATCHING'
      AND (data IS NULL OR NOT (data ? 'text') OR NOT (data ? 'correctAnswer'));
    GET DIAGNOSTICS skipped_count = ROW_COUNT;
    RAISE NOTICE 'MATCHING items skipped (нет данных эталона, data = NULL): %', skipped_count;

    -- Обнулить prompt/correct_answer для MATCHING: эталон теперь только в data.
    UPDATE task_items
    SET prompt = NULL, correct_answer = NULL
    WHERE item_type = 'MATCHING';
    GET DIAGNOSTICS cleared_count = ROW_COUNT;
    RAISE NOTICE 'MATCHING items prompt/correct_answer cleared: %', cleared_count;
END $$;

-- CHOICE_SEQUENCE удаляется: механика OGE Listening переводится на MATCHING,
-- CHECK-констрейнт пересоздаётся без CHOICE_SEQUENCE (изменения 028 не трогаем — вынесены сюда).
UPDATE exam_mechanics
SET base_item_type = 'MATCHING'
WHERE base_item_type = 'CHOICE_SEQUENCE';

ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_base_item_type;
ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL
    OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));

-- Новая схема format_rules (layout "matching"):
--   {"layout":"matching","items":{"count":N},"answer":{"type":"enum","values":[...],"example":"..."}}
-- пункты — утверждения/вопросы (data.text), ответ — вариант из answer.values (data.correctAnswer).
-- EGE Listening Matching: 6 утверждений, ответ — буква говорящего (A–F).
UPDATE exam_mechanics
SET format_rules = '{"layout":"matching","items":{"count":6},"speakers":["A","B","C","D","E","F"],"answer":{"type":"enum","values":["A","B","C","D","E","F"],"example":"каждому утверждению (1–6) — буква говорящего (A–F)"}}'::jsonb
WHERE mechanic_key = 'EGE_LISTENING_MATCHING';

-- OGE Listening Matching (бывший CHOICE_SEQUENCE): 4 вопроса, ответ — номер выбранного варианта (1–3).
UPDATE exam_mechanics
SET format_rules = '{"layout":"matching","items":{"count":4},"answer":{"type":"enum","values":["1","2","3"],"example":"каждому вопросу (1–4) — номер выбранного варианта (1–3)"}}'::jsonb
WHERE mechanic_key = 'OGE_LISTENING_MATCHING';

-- Перенос data для MATCHING необратим (старые left_label/right_label уничтожаются).
-- rollback UPDATE exam_mechanics SET format_rules = '{"layout":"pairs_input","statements":7,"speakers":["A","B","C","D","E","F"],"answer":{"type":"pairs","pairs":6,"letterOnce":"A-F","digitRange":[1,7],"digitUnique":true,"separator":"single_space","example":"A3 B1 C5 D7 E2 F4"}}'::jsonb WHERE mechanic_key = 'EGE_LISTENING_MATCHING';
-- rollback UPDATE exam_mechanics SET format_rules = '{"layout":"sequence_input","questions":4,"optionsPerQuestion":3,"answer":{"type":"choice_sequence","length":4,"values":[1,2,3],"example":"2314"}}'::jsonb, base_item_type = 'CHOICE_SEQUENCE' WHERE mechanic_key = 'OGE_LISTENING_MATCHING';
-- rollback ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_base_item_type;
-- rollback ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'CHOICE_SEQUENCE'));
-- rollback ALTER TABLE task_items ALTER COLUMN prompt SET NOT NULL;
-- rollback ALTER TABLE task_items RENAME COLUMN data TO content;
