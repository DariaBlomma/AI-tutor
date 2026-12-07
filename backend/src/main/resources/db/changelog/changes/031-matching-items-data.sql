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

-- changeset aitutor:031-matching-items-rename
-- Comment(s): Перевод MATCHING на новую структуру пункта data {text, correctAnswer, explanation?}.
-- 1) task_items.content -> task_items.data; prompt становится необязательным
--    (для MATCHING = NULL, эталон хранится в data.correctAnswer).
ALTER TABLE task_items RENAME COLUMN content TO data;

ALTER TABLE task_items ALTER COLUMN prompt DROP NOT NULL;

-- rollback ALTER TABLE task_items ALTER COLUMN prompt SET NOT NULL;
-- rollback ALTER TABLE task_items RENAME COLUMN data TO content;

-- changeset aitutor:031-matching-items-migrate splitStatements:false
-- Comment(s): Best-effort перенос существующих MATCHING-пунктов из старого content
-- {left_label, right_label, explanation} в data {text, correctAnswer, explanation}
-- (left_label -> text, right_label -> correctAnswer). Без данных эталона — data = NULL
-- и логирование пропуска (dev-база, данные тестовые). Перенос необратим
-- (старые left_label/right_label уничтожаются) — rollback отсутствует намеренно.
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

-- changeset aitutor:031-choice-sequence-removal
-- Comment(s): CHOICE_SEQUENCE полностью удаляется из модели (enum, валидаторы, сиды, фронтенд):
-- механика OGE Listening переводится на MATCHING, CHECK-констрейнт пересоздаётся без
-- CHOICE_SEQUENCE (изменения 028 не трогаем — вынесены сюда).
UPDATE exam_mechanics
SET base_item_type = 'MATCHING'
WHERE base_item_type = 'CHOICE_SEQUENCE';

ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_base_item_type;
ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL
    OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'));

-- rollback ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_base_item_type;
-- rollback ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'CHOICE_SEQUENCE'));
-- rollback UPDATE exam_mechanics SET base_item_type = 'CHOICE_SEQUENCE' WHERE mechanic_key = 'OGE_LISTENING_MATCHING';

-- changeset aitutor:031-matching-format-rules
-- Comment(s): Новая схема format_rules (layout "matching"):
--   {"layout":"matching","items":{"count":7},"answer":{"type":"enum","range":["A","F"],"pairs":6,"letterOnce":true,"example":"1A 2B …"}}
-- пункты — утверждения (data.text); ответ — пара «цифра+буква»: цифра — номер утверждения
-- (1..items.count), буква — говорящий из диапазона answer.range. Пар ровно answer.pairs;
-- одно утверждение лишнее (без пары) — его пункт хранится без эталона (data.correctAnswer = NULL).
-- EGE Listening Matching: 7 утверждений, 6 пар, говорящие A–F (буквы без повторов — letterOnce).
UPDATE exam_mechanics
SET format_rules = '{"layout":"matching","items":{"count":7},"answer":{"type":"enum","range":["A","F"],"pairs":6,"letterOnce":true,"example":"1A 2B 3C 4D 5E 6F"}}'::jsonb
WHERE mechanic_key = 'EGE_LISTENING_MATCHING';

-- OGE Listening Matching (бывший CHOICE_SEQUENCE): переведён на matching из-за удаления CHOICE_SEQUENCE.
-- ОГЭ Listening: правила ответа/пар — сделаем позже (уточним формат), сейчас минимальная схема.
UPDATE exam_mechanics
SET format_rules = '{"layout":"matching","items":{"count":4},"answer":{"type":"enum","range":["A","C"],"example":"1A 2B 3C 4D"}}'::jsonb
WHERE mechanic_key = 'OGE_LISTENING_MATCHING';

-- rollback UPDATE exam_mechanics SET format_rules = '{"layout":"sequence_input","questions":4,"optionsPerQuestion":3,"answer":{"type":"choice_sequence","length":4,"values":[1,2,3],"example":"2314"}}'::jsonb WHERE mechanic_key = 'OGE_LISTENING_MATCHING';
-- rollback UPDATE exam_mechanics SET format_rules = '{"layout":"pairs_input","statements":7,"speakers":["A","B","C","D","E","F"],"answer":{"type":"pairs","pairs":6,"letterOnce":"A-F","digitRange":[1,7],"digitUnique":true,"separator":"single_space","example":"A3 B1 C5 D7 E2 F4"}}'::jsonb WHERE mechanic_key = 'EGE_LISTENING_MATCHING';

-- changeset aitutor:031-matching-format-rules-v2
-- Comment(s): Актуальная схема format_rules для EGE Listening Matching (7 утверждений, 6 пар,
-- letterOnce). Отдельный changeset потому, что clearChecksums не перезапускает уже применённые
-- записи: на БД, где 031-matching-format-rules применён со старой схемой (count:6),
-- этот UPDATE зафиксирует текущие правила. Идемпотентно для свежих БД.
UPDATE exam_mechanics
SET format_rules = '{"layout":"matching","items":{"count":7},"answer":{"type":"enum","range":["A","F"],"pairs":6,"letterOnce":true,"example":"1A 2B 3C 4D 5E 6F"}}'::jsonb
WHERE mechanic_key = 'EGE_LISTENING_MATCHING';

-- rollback UPDATE exam_mechanics SET format_rules = '{"layout":"matching","items":{"count":7},"answer":{"type":"enum","range":["A","F"],"pairs":6,"letterOnce":true,"example":"1A 2B 3C 4D 5E 6F"}}'::jsonb WHERE mechanic_key = 'EGE_LISTENING_MATCHING';
