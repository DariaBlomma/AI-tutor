-- liquibase formatted sql

-- changeset aitutor:017-seed-exam-mechanics-2027
-- Comment(s): Сиды каталога экзамен-механик на 2027.
-- Источник: спецификация ФИПИ 2027.
-- Дата актуализации: 2026-12-16.
INSERT INTO exam_mechanics
    (mechanic_key, exam_type, exam_year, exam_task_number, name, mechanic,
     format_version, scoring_model, format_rules, scoring, valid_from_year, valid_to_year, status)
VALUES
    ('EGE_LISTENING_MATCHING', 'EGE', 2027, '1', '1. Аудирование', 'MATCHING',
     1, 'deduction',
     '{"layout":"matching","items":{"count":7},"answer":{"type":"enum","range":["A","F"],"pairs":6,"letterOnce":true,"example":"1A 2B 3C 4D 5E 6F"}}'::jsonb,
     '{"model":"deduction","maxScore":2,"perError":1,"floor":0,"expectedAnswers":6}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('EGE_GRAMMAR', 'EGE', 2027, '19-24', '19-24. Грамматика', 'GAP_FILL',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":6},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":6}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('EGE_WORD_FORMATION', 'EGE', 2027, '25-29', '25-29. Словообразование', 'WORD_FORMATION',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":5},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":5}'::jsonb,
     2027, NULL, 'ACTIVE')

    -- TODO: OGE_LISTENING_MATCHING — добавить, когда уточним формат ОГЭ Аудирование 2027
    -- ('OGE_LISTENING_MATCHING', 'OGE', 2027, '1-4', '1-4. Аудирование', 'MATCHING',
    --  1, 'per_correct',
    --  '{"layout":"matching","items":{"count":4},"answer":{"type":"enum","range":["A","C"],"example":"1A 2B 3C 4D"}}'::jsonb,
    --  '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":4}'::jsonb,
    --  2027, NULL, 'ACTIVE'),

    ,('OGE_GRAMMAR', 'OGE', 2027, '20-28', '20-28. Грамматика', 'GAP_FILL',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":9},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":9}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('OGE_WORD_FORMATION', 'OGE', 2027, '29-34', '29-34. Словообразование', 'WORD_FORMATION',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":6},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":6}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('OGE_READING_TFNS', 'OGE', 2027, '13-19', '13-19. Чтение (True/False/Not stated)', 'TFNS',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":7},"answer":{"type":"enum","values":["1","2","3"]}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":7}'::jsonb,
     2027, NULL, 'ACTIVE')
ON CONFLICT (mechanic_key, exam_year) DO NOTHING;

-- rollback DELETE FROM exam_mechanics WHERE exam_year = 2027;

-- Уникальный индекс для идемпотентности сидов (ON CONFLICT DO NOTHING)
CREATE UNIQUE INDEX uq_exam_mechanics_key_year ON exam_mechanics (mechanic_key, exam_year);

--rollback DROP INDEX IF EXISTS uq_exam_mechanics_key_year;