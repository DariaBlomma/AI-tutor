-- liquibase formatted sql

-- changeset aitutor:023-seed-oge-speaking-interview
-- Comment(s): Сид каталога устной части ОГЭ на 2027 (Задание 2 — Диалог расспрос).
-- Формат как у ЕГЭ-интервью (speaking_interview): аудио в tasks.context, обязательная
-- расшифровка записи, пунктов нет. Баллы ставит учитель вручную (scoring_model = manual),
-- maxScore — 6 (по спецификации ОГЭ). Механика SPEAKING_INTERVIEW уже разрешена
-- CHECK-констрейнтами (миграция 019), код бэка и фронта привязан к механике, а не к экзамену.
INSERT INTO exam_mechanics
    (mechanic_key, exam_type, exam_year, exam_task_number, name, mechanic,
     format_version, scoring_model, format_rules, scoring, valid_from_year, valid_to_year, status)
VALUES
    ('OGE_SPEAKING_INTERVIEW', 'OGE', 2027, '2', 'Устная часть: Задание 2 (Диалог расспрос)', 'SPEAKING_INTERVIEW',
     1, 'manual',
     '{"layout":"speaking_interview","audio":{"required":true}}'::jsonb,
     '{"model":"manual","maxScore":6}'::jsonb,
     2027, NULL, 'ACTIVE')
ON CONFLICT (mechanic_key, exam_year) DO NOTHING;

-- rollback DELETE FROM exam_mechanics WHERE mechanic_key = 'OGE_SPEAKING_INTERVIEW' AND exam_year = 2027;
