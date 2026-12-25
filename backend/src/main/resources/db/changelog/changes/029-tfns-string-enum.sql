-- liquibase formatted sql

-- changeset aitutor:029-tfns-string-enum
-- Comment(s): Канон ответов TFNS — строковый енум TRUE / FALSE / NOT STATED (как требует обычная
-- механика в TaskContentValidator.validateTfns). Раньше форматтер ОГЭ-чтения (OGE_READING_TFNS,
-- сид 017) задавал значения ответа цифрами 1/2/3 — рассинхрон с обычной механикой и проверкой.
-- 1) format_rules.answer.values -> ["TRUE","FALSE","NOT STATED"]: валидация экзамен-механик
--    (PerItemFormatValidator) читает значения из format_rules, отдельно хардкодить не нужно.
-- 2) Перевод данных на слова (только у заданий с экзамен-механикой TFNS; у обычных заданий
--    exam_mechanic_id NULL и JOIN их не затрагивает): эталоны task_items.correct_answer
--    и ответы учеников student_work_item_progress.student_answer.

UPDATE exam_mechanics
SET format_rules = jsonb_set(format_rules, '{answer,values}', '["TRUE","FALSE","NOT STATED"]'::jsonb)
WHERE mechanic_key = 'OGE_READING_TFNS' AND exam_year = 2027;

UPDATE task_items ti
SET correct_answer = CASE ti.correct_answer
    WHEN '1' THEN 'TRUE'
    WHEN '2' THEN 'FALSE'
    WHEN '3' THEN 'NOT STATED'
END
FROM tasks t
JOIN exam_mechanics em ON em.id = t.exam_mechanic_id
WHERE ti.task_id = t.id
  AND em.mechanic = 'TFNS'
  AND ti.correct_answer IN ('1', '2', '3');

UPDATE student_work_item_progress sip
SET student_answer = CASE sip.student_answer
    WHEN '1' THEN 'TRUE'
    WHEN '2' THEN 'FALSE'
    WHEN '3' THEN 'NOT STATED'
END
FROM task_items ti
JOIN tasks t ON t.id = ti.task_id
JOIN exam_mechanics em ON em.id = t.exam_mechanic_id
WHERE sip.task_item_id = ti.id
  AND em.mechanic = 'TFNS'
  AND sip.student_answer IN ('1', '2', '3');

-- rollback UPDATE exam_mechanics SET format_rules = jsonb_set(format_rules, '{answer,values}', '["1","2","3"]'::jsonb) WHERE mechanic_key = 'OGE_READING_TFNS' AND exam_year = 2027;
-- rollback UPDATE task_items ti SET correct_answer = CASE ti.correct_answer WHEN 'TRUE' THEN '1' WHEN 'FALSE' THEN '2' WHEN 'NOT STATED' THEN '3' END FROM tasks t JOIN exam_mechanics em ON em.id = t.exam_mechanic_id WHERE ti.task_id = t.id AND em.mechanic = 'TFNS' AND ti.correct_answer IN ('TRUE', 'FALSE', 'NOT STATED');
-- rollback UPDATE student_work_item_progress sip SET student_answer = CASE sip.student_answer WHEN 'TRUE' THEN '1' WHEN 'FALSE' THEN '2' WHEN 'NOT STATED' THEN '3' END FROM task_items ti JOIN tasks t ON t.id = ti.task_id JOIN exam_mechanics em ON em.id = t.exam_mechanic_id WHERE sip.task_item_id = ti.id AND em.mechanic = 'TFNS' AND sip.student_answer IN ('TRUE', 'FALSE', 'NOT STATED');
