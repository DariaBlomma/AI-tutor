-- liquibase formatted sql

-- changeset aitutor:021-seed-speaking-mechanics-2027
-- Comment(s): Сиды каталога устной части ЕГЭ на 2027 (Задание 2 и Задание 3).
-- Формат: layout speaking_questions (N вопросов без эталона — task_items.prompt) и
-- speaking_interview (аудио в tasks.context, пунктов нет). Баллы ставит учитель вручную
-- (scoring_model = manual): maxScore — максимум для формы проверки, авто-подсчёта нет.
INSERT INTO exam_mechanics
    (mechanic_key, exam_type, exam_year, exam_task_number, name, mechanic,
     format_version, scoring_model, format_rules, scoring, valid_from_year, valid_to_year, status)
VALUES
    ('EGE_SPEAKING_QUESTIONS', 'EGE', 2027, '2', 'Устная часть: Задание 2 (Диалог-расспрос)', 'SPEAKING_QUESTIONS',
     1, 'manual',
     '{"layout":"speaking_questions","items":{"count":4},"answer":{"type":"none"}}'::jsonb,
     '{"model":"manual","maxScore":4}'::jsonb,
     2027, NULL, 'ACTIVE'),

    ('EGE_SPEAKING_INTERVIEW', 'EGE', 2027, '3', 'Устная часть: Задание 3 (Интервью)', 'SPEAKING_INTERVIEW',
     1, 'manual',
     '{"layout":"speaking_interview","audio":{"required":true}}'::jsonb,
     '{"model":"manual","maxScore":5}'::jsonb,
     2027, NULL, 'ACTIVE')
ON CONFLICT (mechanic_key, exam_year) DO NOTHING;

-- rollback DELETE FROM exam_mechanics WHERE mechanic_key IN ('EGE_SPEAKING_QUESTIONS', 'EGE_SPEAKING_INTERVIEW') AND exam_year = 2027;
