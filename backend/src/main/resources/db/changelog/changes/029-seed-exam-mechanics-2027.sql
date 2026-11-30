-- liquibase formatted sql

-- changeset aitutor:029-seed-exam-mechanics-2027
-- Comment(s): Сиды каталога экзамен-механик на 2027 (format_version=1).
-- Набор строк и параметры format_rules/scoring — по ТЗ (раздел 2 плана). Статус ACTIVE,
-- valid_from_year=2027, valid_to_year=NULL (действует по настоящее время).
-- scoring: EGE Listening #1 — deduction (maxScore 2, perError 1, floor 0); остальные — per_correct по 1 баллу.
INSERT INTO exam_mechanics
    (mechanic_key, exam_type, exam_year, exam_task_number, name, base_item_type,
     format_version, scoring_model, format_rules, scoring, valid_from_year, valid_to_year, status)
VALUES
    ('EGE_LISTENING_1', 'EGE', 2027, '1', '1. Аудирование', 'MATCHING',
     1, 'deduction',
     '{"layout":"pairs_input","statements":7,"speakers":["A","B","C","D","E","F"],"answer":{"type":"pairs","pairs":6,"letterOnce":"A-F","digitRange":[1,7],"digitUnique":true,"separator":"single_space","example":"A3 B1 C5 D7 E2 F4"}}'::jsonb,
     '{"model":"deduction","maxScore":2,"perError":1,"floor":0}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('EGE_GRAMMAR', 'EGE', 2027, '19-24', '19-24. Грамматика', 'GAP_FILL',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":6},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('EGE_WORD_FORMATION', 'EGE', 2027, '25-29', '25-29. Словообразование', 'WORD_FORMATION',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":5},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('OGE_LISTENING_1', 'OGE', 2027, '1-4', '1-4. Аудирование', 'CHOICE_SEQUENCE',
     1, 'per_correct',
     '{"layout":"sequence_input","questions":4,"optionsPerQuestion":3,"answer":{"type":"choice_sequence","length":4,"values":[1,2,3],"example":"2314"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('OGE_GRAMMAR', 'OGE', 2027, '20-28', '20-28. Грамматика', 'GAP_FILL',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":9},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('OGE_WORD_FORMATION', 'OGE', 2027, '29-34', '29-34. Словообразование', 'WORD_FORMATION',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":6},"answer":{"type":"text"}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('OGE_READING_TFNS', 'OGE', 2027, '13-19', '13-19. Чтение (True/False/Not stated)', 'TFNS',
     1, 'per_correct',
     '{"layout":"per_item","items":{"count":7},"answer":{"type":"enum","values":["1","2","3"]}}'::jsonb,
     '{"model":"per_correct","pointsPerCorrect":1}'::jsonb,
     2027, NULL, 'ACTIVE');

-- rollback DELETE FROM exam_mechanics WHERE exam_year = 2027 AND mechanic_key IN ('EGE_LISTENING_1', 'EGE_GRAMMAR', 'EGE_WORD_FORMATION', 'OGE_LISTENING_1', 'OGE_GRAMMAR', 'OGE_WORD_FORMATION', 'OGE_READING_TFNS');
