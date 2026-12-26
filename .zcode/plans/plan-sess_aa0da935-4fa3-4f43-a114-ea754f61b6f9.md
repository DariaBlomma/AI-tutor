# TFNS: строковый енум в format_rules + чипы на экране ученика

## Context

ОГЭ-механика `OGE_READING_TFNS` хранит эталоны цифрами `1/2/3` (сид 017), обычная механика TFNS — словами `TRUE/FALSE/NOT STATED`. Проверка — точное сравнение строк, экран ученика — свободный ввод: на ОГЭ-TFNS всё падает (цифры против слов).

Решения пользователя:
- **Канон — строковый енум `TRUE/FALSE/NOT STATED` везде**; format_rules **остаются и перерабатываются под строки**.
- **Все экзамен-механики опираются на JSON-валидацию format_rules** (как сейчас через `PerItemFormatValidator`) — валидатор механики TFNS и правила не расходятся.
- **Чипы на экране ученика в обоих вариантах механики**, подпись всегда «цифра — строка» («1 — True»), нигде голых цифр.
- DRY/SOLID, стиль затронутых мест по `frontend/FRONTEND_CODE_STYLE.md`.

## Бэкенд / БД

**Новая миграция `029-tfns-string-enum.sql`** (применённый сид 017 не правим — чекуммы liquibase; новый changeset чинит и существующие БД, и свежие, где 017 накатит цифры, а 029 их переведёт). Конвенции — как в 028 (`--changeset aitutor:029-...`, rollback-строки):

1. `UPDATE exam_mechanics SET format_rules = jsonb_set(format_rules, '{answer,values}', '["TRUE","FALSE","NOT STATED"]'::jsonb) WHERE mechanic_key='OGE_READING_TFNS' AND exam_year=2027;`
2. Перевод эталонов: `task_items.correct_answer` `'1'→'TRUE'`, `'2'→'FALSE'`, `'3'→'NOT STATED'` (JOIN tasks → exam_mechanics, WHERE `em.mechanic='TFNS' AND correct_answer IN ('1','2','3')`; у обычных заданий `exam_mechanic_id` NULL — JOIN их не трогает).
3. То же для ответов учеников: `student_work_item_progress.student_answer`.
4. Rollback — обратные маппинги (JOIN с exam_mechanics исключает обычные задания).

**Код бэка не меняется** (валидация идёт через format_rules): `PerItemFormatValidator` читает values из правил (теперь слова — совпадает с `validateTfns`), `ExactMatchChecker` не трогаем. Только комментарий «TFNS 1/2/3» → строки в PerItemFormatValidator.java:17. Регистрация 029 в `db.changelog-master.yaml`.

## Фронт

1. **Единый набор чипов (DRY)**: в `task/data/index.ts` рядом с `TFNS_ANSWERS` — константа `TFNS_CHIP_OPTIONS` (value — канонические слова, label — «1 — True» / «2 — False» / «3 — Not stated»).
2. **Удалить `tfnsChipOptions(rules)`** из `task/utils/examFormat.ts` (98–109): чипы больше не зависят от правил — источник один. В `inferMechanicFallback` (examFormat.ts:290) values → `['TRUE','FALSE','NOT STATED']`.
3. **TaskForm.tsx**: убрать вычисление `tfnsChips` (371) и передачу `tfnsOptions` в TaskItemCard (675).
4. **TaskItemCard**: дефолтные чипы = `TFNS_CHIP_OPTIONS`; убрать проп `tfnsOptions` из `TaskItemCard/types/index.ts` (22–23). Итог: форма учителя показывает «1 — True» и для обычной TFNS, и для экзамен-TFNS.
5. **Экран ученика `StudentWorkExecutionView.tsx`**: для `mechanic === 'TFNS'` вместо `BaseInputText` — чипы из `TFNS_CHIP_OPTIONS` (клик → `setAnswer(option.value)`, disabled — как у инпута сейчас). Стили `.chips/.chip/.chipSelected` — из `TaskItemCard.module.scss` в scss вью (общего чип-компонента в ui-kit нет). Остальные механики — свободный ввод как раньше.
6. Не меняются: `buildTaskPayload.ts:62`, `validateTaskForm.ts`, `taskFormHydration.ts` (после миграции экзамен-ответы — слова, гидрируются), отчёты (рендерят сохранённые строки — теперь слова).

## Проверки

- Бэк: `mvn test` (JDK 21).
- Фронт: vitest (`vitest.config.ts`, Node 20), eslint (Node 18), `vite build` — с PATH на nvm-бины.
- Миграцию и UI в браузере/БД проверяет пользователь (как обычно).

## Примечания

- В отчётах ответы теперь показываются словами (`TRUE/FALSE/NOT STATED`) — «1 — True» в отчётах не делаем, чипы были требованием только для экрана ученика.