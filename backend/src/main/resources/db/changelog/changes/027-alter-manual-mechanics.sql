-- liquibase formatted sql

-- changeset aitutor:027-alter-manual-mechanics
-- Comment(s): Новые механики ручной проверки: чтение вслух (READING_ALOUD — ЕГЭ/ОГЭ Задание 1),
-- личное письмо (PERSONAL_LETTER — ЕГЭ Задание 37 / ОГЭ Задание 35), эссе (ESSAY — ЕГЭ Задание 38).
-- Все форматы — manual scoring: ученик сдаёт работу на проверку учителю (расшифровка с цветами,
-- комментарий, балл в work_reviews). Материал: чтение/письмо — текст задания в tasks.context
-- (type=SPEAKING, description — обычный текст из textarea); эссе — type=ESSAY с двумя вариантами
-- задания (таблица/график — по 2 описания и по 2 картинки). Пунктов нет.
ALTER TABLE tasks DROP CONSTRAINT chk_tasks_mechanic;
ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic
    CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING',
                        'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW', 'SPEAKING_MONOLOGUE',
                        'READING_ALOUD', 'PERSONAL_LETTER', 'ESSAY'));

ALTER TABLE exam_mechanics DROP CONSTRAINT chk_em_mechanic;
ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_mechanic
    CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING',
                        'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW', 'SPEAKING_MONOLOGUE',
                        'READING_ALOUD', 'PERSONAL_LETTER', 'ESSAY'));

--rollback ALTER TABLE exam_mechanics DROP CONSTRAINT IF EXISTS chk_em_mechanic;
--rollback ALTER TABLE exam_mechanics ADD CONSTRAINT chk_em_mechanic
--rollback     CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW', 'SPEAKING_MONOLOGUE'));
--rollback ALTER TABLE tasks DROP CONSTRAINT IF EXISTS chk_tasks_mechanic;
--rollback ALTER TABLE tasks ADD CONSTRAINT chk_tasks_mechanic
--rollback     CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW', 'SPEAKING_MONOLOGUE'));
