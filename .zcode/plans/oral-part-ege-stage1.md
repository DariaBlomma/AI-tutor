# План: Устная часть ЕГЭ — Этап 1 (MVP)

Источник требований — `../../plans/oral_part_ege.md` (раздел 2 «Этап 1» и раздел 4 «Общие требования»). Этап 2 (режимы HARD/MEDIUM/LIGHT, таймеры, заметки) — вне объёма, по отдельной отмашке.

Порядок работ: backend → frontend. Затронутые места на фронте сразу оформлять по `../../frontend/FRONTEND_CODE_STYLE.md`. Не трогаем: дедлайны, теги грамматических/лексических типов (`task_types`), ограничения аудио, существующие механики и их валидаторы.

---

## 1. Решения пользователя (21.12.2026, по развилкам)

| Развилка | Решение |
|---|---|
| Моделирование двух новых форматов | **Через каталог `exam_mechanics`** (как MATCHING: выбор через экзамен-механики, ветвление по `format_rules.layout` + реестр формат-валидаторов) |
| Хранение проверки учителя | **Отдельная таблица `work_reviews`** (1:1 к `student_work`); `student_work.teacher_report` не трогаем — зарезервирован под ИИ |
| Статус после сохранения проверки | **`COMPLETED` («Выполнено»)**, без нового статуса |
| Цвета разметки | **Office-палитра**: ярко-зелёный `#00B050`, светло-зелёный `#92D050`, синий `#0070C0`, красный `#FF0000` |

Решения, уже зафиксированные правилами проекта (заново не спрашивать):

- **Rich-text — `BaseRichTextEditor` (Tiptap 3), не Quill из ТЗ.** Правило из фичи расшифровки: новые rich-text поля делаются через `BaseRichTextEditor`, хранение — HTML как есть, показ — `BaseRichTextViewer` без innerHTML.
- **Аудио «Интервью»** — готовая инфраструктура (ссылка или файл, `BaseAudioUpload`, `context AUDIO`), ограничения не меняем.
- **`difficulty_name`** — nullable (вариант из ТЗ §4.2), enum `SpeakingDifficulty` (HARD/MEDIUM/LIGHT), на Этапе 1 не используется в UI и логике.
- Расшифровка записи в `context.transcript` остаётся редактируемой всегда (существующее правило) — не путать с расшифровкой ответа ученика из проверки.

---

## 2. Текущее состояние (по разведке кода)

### 2.1. Backend (`../../backend`, Java 21, Spring Boot, Liquibase, PostgreSQL)

- Механика задания — enum `enums/TaskMechanic.java` (`WORD_FORMATION`, `GAP_FILL`, `TFNS`, `MATCHING`), колонка `tasks.mechanic` NOT NULL, CHECK в миграции `005-create-tasks-table.sql:42`. Экзамен-механики хранят ту же механику (`exam_mechanics.mechanic`, CHECK в `004-create-exam-mechanics-table.sql:26`).
- Каталог `exam_mechanics`: `mechanic_key`, `exam_type`, `exam_year`, `exam_task_number`, `name`, `mechanic`, `scoring_model`, `format_rules` JSONB NOT NULL, `scoring` JSONB NOT NULL (`maxScore` живёт здесь), уникальность `(mechanic_key, exam_year)`, сид-образец — `017-seed-exam-mechanics-2027.sql`. Дропдаун активных механик — `GET /tasks/exam-mechanics/active` → `ExamMechanicDropdownItem` (несёт `mechanic`, `formatRules`, `scoring`).
- Валидация формата экзамена — **реестр по layout**: `services/task/format/FormatValidatorRegistry.java` читает `format_rules.layout` и делегирует `ExamFormatValidator` (сейчас `MatchingFormatValidator` layout `matching`, `PerItemFormatValidator` layout `per_item`). Вызывается из `TaskService.validateExamOrGeneric` (`TaskService.java:421`).
- `TaskCreateRequest.items` — `@NotEmpty` (`dto/task/TaskCreateRequest.java:29`); у `TaskUpdateRequest` — то же (снять синхронно).
- Работы ученика: `entities/StudentWork.java`, статусы `enums/TaskAssignmentStatus.java` — `PENDING_REVIEW` («На проверке») и `NEEDS_REVISION` **уже есть в enum и CHECK миграции 007, но переходов в коде нет**. Существующие переходы: assign/cancel (`StudentWorkService`), start (ASSIGNED→IN_PROGRESS), per-item submit, complete (`StudentExecutionService`), автоперевод в EXPIRED (`@Scheduled` раз в 15 мин).
- **Проверки учителя не существует**: ни сущности, ни score-полей; в отчёте `WorkReportDetailDto` `score`/`maxScore` заполняются только `ExamScoreCalculator` по моделям `deduction`/`per_correct` — на неизвестной модели бросает `InvalidRequestException` (`ExamScoreCalculator.java:52-65`). Учительский отчёт — `TeacherReportService.getWorkReport` (~123-151) считает по той же схеме.
- Отчёт ученика `GET /student/work/{workId}/report` и учительский `GET /teacher/students/{studentId}/work/{workId}/report` доступны **только при COMPLETED** (409 иначе, `StudentExecutionService.java:393-401`).
- Лок содержимого задания: `TaskService.isContentLocked` = `isAssigned` (только ASSIGNED/IN_PROGRESS, `TaskService.java:492-495`) ∪ `isSolved` (COMPLETED) → **работы в PENDING_REVIEW сейчас лок не закрывают** (дыра для нашей фичи). При локе: `assertItemsUnchanged`/`sameContext` (JSON-сравнение, `transcript` исключён), name/instruction/теги всегда редактируемые. Флаг для UI — `GET /tasks/by-public-id/{publicId}/usage`.
- Список работ ученика у учителя: `GET /teacher/reports/{studentId}/works` — **фильтр `status` уже поддерживается** (`TeacherReportController.java:44`), т.е. чип «На проверке» заработает без изменений бэка.
- Аудио: `context AUDIO {audioUrl|url, transcript?, title?}`; upload/стриминг/права — `AudioFileController` (`/audio/files/**`), доступ ученика проверяется по назначению. Трогать не нужно.
- Миграции: Liquibase, `db/changelog/changes/`, последний файл `018`, формат `NNN-описание.sql`, `--changeset aitutor:...`, `--rollback`.

### 2.2. Frontend (`../../frontend`, React 18 + TS, TanStack Router/Query, axios)

- Ветвление по типу — внутри компонентов, по `task.mechanic` и `parseTaskContext(...).type`; роутов на тип нет.
- Форма банка: `task/ui/widgets/TaskForm/TaskForm.tsx` ветвится по `examType` и `rules.layout` (`'matching' | 'per_item'`, распарсенным из `format_rules`, `task/utils/examFormat.ts:9-17`); item-карточки — `TaskItemCard`, аудирование — `TaskExamFormatFields` (аудио «Ссылка/Файл» + `BaseAudioUpload` + расшифровка). Состояние формы — `task/types/forms.ts`, пайплайн: `validateTaskForm` → `buildTaskPayload` (+`buildAudioContext`) → `TasksBankService`; гидрация — `task/utils/taskFormHydration.ts`.
- Дропдаун механики: `TaskMechanicSelect` → `TASK_MECHANICS_OPTIONS` из `task/data/index.ts` (`TASK_MECHANICS_LABELS`, `TASK_MECHANICS_ORDER` — MATCHING исключён: экзамен-only). Тип `TaskMechanic` и `ExamFormatLayout` — `task/types/models/index.ts`.
- Экран ученика: `student/ui/views/StudentWorkExecutionView/StudentWorkExecutionView.tsx` (+ `student/hooks/useWorkExecution.ts`) — ветки по механике; кнопки «Сдать на проверку» нет нигде. API — `student/services/StudentWorkService.ts`.
- Навигация по работам: `reports/ui/base/ReportsAssignmentItem/ReportsAssignmentItem.tsx` (ученик: ASSIGNED/IN_PROGRESS→execution, COMPLETED→отчёт; учитель: COMPLETED→отчёт). Чипы «На проверке» в фильтрах уже есть (`reports/ui/widgets/ReportsAssignmentFilters/`).
- Экран отчёта (общий учителю и ученику): `reports/ui/views/ReportDetailView/` + `ReportSummary` (уже рисует «Баллы: X / Y» при ненулевых score/maxScore).
- Rich text: `shared/ui-kit/BaseRichTextEditor/` (Tiptap 3.35.3, только StarterKit, тулбар Ж/К/Ч/списки/undo; контролируемый режим и react-hook-form), `RichTextEditorCore.tsx`. **Поддержки цвета нет** (`@tiptap/extension-text-style` не установлен). `BaseRichTextViewer` + `parseRichText` (`shared/utils/rich-text-utils.ts`) — whitelist тегов `p, br, ul, ol, li, strong, b, em, i, u`, **атрибуты отбрасываются все** → цветные span надо добавить в whitelist и рендер.
- Плеер: `shared/ui-kit/AudioPlayer` + `task/ui/widgets/TaskListeningMaterial/`.
- Сборка/проверки — см. [[build-tooling-quirks]]: eslint на Node 18, `tsc -b tsconfig.app.json --force` и `vite build` на Node 20 (`npm run type-check` сломан), бэк-тесты во временной копии на JDK 21.

---

## 3. Целевая архитектура

### 3.1. Данные и миграции

**Миграция `019-alter-speaking-mechanics.sql`** (одна — констрейнты + колонка):
- `chk_tasks_mechanic` (005) и `chk_em_mechanic` (004): drop + re-add с добавкой `'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW'`.
- `student_work`: колонка `difficulty_name VARCHAR(20) NULL CHECK (chk_student_work_difficulty: IN ('HARD','MEDIUM','LIGHT'))` — закладка Этапа 2, без default.

**Миграция `020-create-work-reviews-table.sql`**:
- `work_reviews`: `id BIGSERIAL PK`, `student_work_id BIGINT NOT NULL` (FK → `student_work.id`), `transcript_html TEXT NOT NULL`, `score INTEGER NOT NULL CHECK (score >= 0)`, `errors_html TEXT`, `comment_html TEXT`, `reviewed_by BIGINT NOT NULL` (FK → `users.id`), `created_at`/`updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP`, `UNIQUE (student_work_id)`. Верхнюю границу балла в CHECK не зашиваем (зависит от механики) — валидирует сервис.

**Миграция `021-seed-speaking-mechanics-2027.sql`** (по образцу 017, `ON CONFLICT (mechanic_key, exam_year) DO NOTHING`):

| mechanic_key | exam_task_number | name | mechanic | scoring_model | format_rules | scoring |
|---|---|---|---|---|---|---|
| `EGE_SPEAKING_QUESTIONS` | `2` | «Устная часть: Задание 2 (Диалог-расспрос)» | `SPEAKING_QUESTIONS` | `manual` | `{"layout":"speaking_questions","items":{"count":4},"answer":{"type":"none"}}` | `{"model":"manual","maxScore":4}` |
| `EGE_SPEAKING_INTERVIEW` | `3` | «Устная часть: Задание 3 (Интервью)» | `SPEAKING_INTERVIEW` | `manual` | `{"layout":"speaking_interview","audio":{"required":true}}` | `{"model":"manual","maxScore":5}` |

Обе: `exam_type='EGE'`, `exam_year=2027`, `format_version=1`, `valid_from_year=2027`, `valid_to_year=NULL`, `status='ACTIVE'`. `scoring_model='manual'` — новое значение колонки (CHECK на неё нет).

**Entities/enums:**
- `enums/TaskMechanic.java`: + `SPEAKING_QUESTIONS`, `SPEAKING_INTERVIEW`.
- `enums/SpeakingDifficulty.java`: `HARD`, `MEDIUM`, `LIGHT`; поле `difficultyName` на `StudentWork` (Этап 1 — не читается/не пишется логикой).
- `entities/WorkReview.java` + `repositories/WorkReviewRepository.java` (корневой пакет репозиториев): `findByWorkId`.

**Хранение содержимого заданий:**
- «Задать вопросы» — 4 `task_items` с `prompt` (вопрос), `correct_answer=NULL`, `data=NULL`; `context=NULL`.
- «Интервью» — `context AUDIO {audioUrl}` (ссылка или `/audio/files/{publicId}`), `transcript` опционален, items нет.

### 3.2. Backend: форматы заданий

| Файл | Изменение |
|---|---|
| `services/task/format/SpeakingQuestionsFormatValidator.java` (новый) | layout `speaking_questions`: items ровно `rules.items.count` (4); у каждого: `prompt` непустой, `correctAnswer=NULL`, `data=NULL`; `context` должен отсутствовать/пустым |
| `services/task/format/SpeakingInterviewFormatValidator.java` (новый) | layout `speaking_interview`: items отсутствуют; `context` обязателен, `type=AUDIO`, есть `url`/`audioUrl`; `transcript`/`title` опциональны (в отличие от MATCHING) |
| `services/task/TaskContentValidator.java` | `validateItem`: cases `SPEAKING_QUESTIONS` (prompt обязателен, correctAnswer/data запрещены) и `SPEAKING_INTERVIEW` (не используется); `validateContext`: для speaking-механик direct-пути — `SPEAKING_QUESTIONS` без материала, `SPEAKING_INTERVIEW` требует AUDIO (защита от прямого вызова без экзамен-механики) |
| `dto/task/TaskCreateRequest.java`, `TaskUpdateRequest.java` | снять `@NotEmpty` с `items`; «хотя бы один пункт» перенести в `TaskService.validateContent` для не-speaking механик |
| `services/task/TaskService.java` | `isAssigned`: добавить `PENDING_REVIEW`, `NEEDS_REVISION` в набор статусов лока (закрыть дыру: контент неизменяем и на период проверки); остальное покрывают `assertItemsUnchanged`/`sameContext` (вопросы = items, аудио = context; расшифровка контекста остаётся редактируемой) |

Экзамен-снапшоты (`examTaskNumber`, `scoringModel`, `formatVersion`) на Task заполняются уже существующим кодом — для speaking ничего дополнительно делать не нужно.

### 3.3. Backend: сдача на проверку (ученик)

- `StudentExecutionService.submitForReview(studentId, workId)`:
  1. `loadOwnedWork` + `assertNotTerminal` (EXPIRED/CANCELLED → 409);
  2. механика задания ∈ {`SPEAKING_QUESTIONS`, `SPEAKING_INTERVIEW`}, иначе 400 «Сдать на проверку можно только устное задание»;
  3. статус ASSIGNED или IN_PROGRESS → `PENDING_REVIEW` (`completedAt` не ставится); иначе 409 «Работа уже сдана или выполнена».
- `StudentWorkController`: `POST /student/work/{workId}/submit-for-review` → `StudentWorkDetailResponse` (пересобрать через `buildDetail`). Матчер `/student/**` → STUDENT уже есть.

### 3.4. Backend: проверка учителя

Новый `SpeakingReviewService` (пакет `services/student`) + `SpeakingReviewController` (`@RequestMapping("/teacher")`, матчер `/teacher/**` TEACHER+ADMIN уже есть):

| Метод и путь | Приём / возврат |
|---|---|
| `GET /teacher/works/{workId}/speaking-review` | `SpeakingReviewFormDto`: workId, studentName, taskName, taskInstruction, mechanic, context, `questions: List<String>` (prompts по position), `maxScore` (из `exam_mechanics.scoring.maxScore`), `review: WorkReviewDto \| null` |
| `PUT /teacher/works/{workId}/speaking-review` | `SpeakingReviewSaveRequest {transcriptHtml @NotBlank, score @NotNull @Min(0), errorsHtml?, commentHtml?}` → сохранённый `WorkReviewDto` |

Правила `saveReview`:
- работа принадлежит ученику этого учителя (переиспользовать `assertTeacherOwnsStudent`), механика speaking;
- статус `PENDING_REVIEW` или `COMPLETED` (правка после проверки разрешена), иначе 409;
- `transcriptHtml` непустой (HTML из `<p></p>`/пробелов считать пустым — хелпер по аналогии с фронтовой `isRichTextBlank`);
- `score` — целое 0..maxScore, иначе 400 (сообщение с максимумом);
- upsert по `UNIQUE(student_work_id)`, `reviewed_by` = текущий учитель, `updated_at` = now;
- если статус был `PENDING_REVIEW` → `COMPLETED` + `completedAt = now` (решение пользователя).

`WorkReviewDto`: `transcriptHtml, score, errorsHtml, commentHtml, reviewedByName, updatedAt`.

### 3.5. Backend: отчёты и результат

- `WorkReportDetailDto`: + `taskInstruction` (String), `speakingQuestions` (List<String>), `speakingReview` (вложенный DTO из `WorkReviewDto`, nullable).
- `StudentExecutionService.getWorkReport` и `TeacherReportService.getWorkReport`: для speaking-механик **не вызывать `ExamScoreCalculator`** (бросит на модели `manual`); `score`/`maxScore` брать из `work_reviews`; `speakingQuestions` — prompts items; `items`/`errorsCount` остаются пустыми/нулевыми (прогрессов нет).
- Списки отчётов (`CompletedReportsService`, `getStudentWorks`) не трогаем: speaking-строки показываются с механикой-чипом, score в списке остаётся null — как у не-экзаменационных заданий.

### 3.6. Frontend: банк заданий (учитель)

| Файл | Изменение |
|---|---|
| `task/types/models/index.ts` | `TaskMechanic` += `SPEAKING_QUESTIONS`, `SPEAKING_INTERVIEW`; `ExamFormatLayout` += `speaking_questions`, `speaking_interview` |
| `task/data/index.ts` | `TASK_MECHANICS_LABELS` += «Задать вопросы» / «Интервью» (для чипов и подписей); **не** добавлять в `TASK_MECHANICS_ORDER` (экзамен-only, как MATCHING); константа `SPEAKING_MAX_SCORES = {SPEAKING_QUESTIONS: 4, SPEAKING_INTERVIEW: 5}` — fallback, основной источник maxScore — scoring механики |
| `task/ui/widgets/TaskSpeakingQuestionsFields/` (новый) | 4 обязательных текстовых поля вопросов (по образцу item-карточек), редактирование блокируется по `itemsLocked` |
| `task/ui/widgets/TaskSpeakingInterviewFields/` (новый) | блок аудио: переключатель «Ссылка \| Файл» + `BaseAudioUpload`/`BaseInputText` (переиспользовать `task/utils/audio-source.ts`, `useAudioUrlCheck`); расшифровка **не требуется**; блокировка по `itemsLocked` как у аудио в `TaskExamFormatFields` |
| `TaskForm.tsx` | ветки по `rules.layout === 'speaking_questions'` / `'speaking_interview'` (инструкция — общий `TaskInstructionSection`) |
| `task/utils/validateTaskForm.ts` | speaking_questions: все 4 вопроса непустые; speaking_interview: аудио выбрано (текст ошибки — общий про аудио) |
| `task/utils/buildTaskPayload.ts` + `examFormat.ts` | questions → items `[{prompt}, ×4]` без correctAnswer/data, context null; interview → `context = buildAudioContext({audioUrl})`; mechanic — из выбранной экзамен-механики (как у MATCHING) |
| `task/utils/taskFormHydration.ts` | гидрация speaking-форм: вопросы из items.prompts, аудио из context |
| `TaskDetailView.tsx` | ветки speaking: показать вопросы/аудио (переиспользовать новые виджеты/`TaskListeningMaterial`); блокировки — по `itemsLocked` без изменений |

Выбор формата в создании: `examType=EGE` → дропдаун экзамен-механик (`useExamMechanics`) покажет обе новые строки с именами из сида — изменений в дропдауне не нужно.

### 3.7. Frontend: экран ученика

| Файл | Изменение |
|---|---|
| `student/services/StudentWorkService.ts` | `submitForReview(workId)` → `POST /student/work/{workId}/submit-for-review` |
| `student/hooks/useWorkExecution.ts` | мутация сдачи + refetch detail |
| `StudentWorkExecutionView.tsx` | ветки по механике: `SPEAKING_QUESTIONS` — список вопросов (read-only, из items), `SPEAKING_INTERVIEW` — `TaskListeningMaterial` (аудио из `parseTaskContext`); кнопка «Сдать на проверку» при speaking и статусе IN_PROGRESS/ASSIGNED; после сдачи (status PENDING_REVIEW) — состояние «Работа сдана на проверку» без кнопки + BackLink «К заданиям» |

Старт работы (`start` на открытии) — без изменений: ASSIGNED→IN_PROGRESS работает и для speaking.

### 3.8. Frontend: проверка (учитель) и результат

Модуль `reports/` (проверка — учительская сторона отчётов):

| Файл | Изменение |
|---|---|
| `reports/types/models/…` | `WorkReportDetailDto` += `taskInstruction`, `speakingQuestions`, `speakingReview`; новый `SpeakingReviewFormDto`/`SpeakingReviewSaveRequest` (зеркала бэка) |
| `reports/services/ReportsTeacherService.ts` | `getSpeakingReviewForm(workId)` → `GET /teacher/works/{workId}/speaking-review`; `saveSpeakingReview(workId, payload)` → `PUT` |
| `reports/ui/widgets/SpeakingMarkupLegend/` (новый) | статическая легенда: чип цвета + подпись для 4 цветов (`#00B050` произношение — сильная ошибка; `#92D050` произношение — слабая; `#0070C0` лексические; `#FF0000` грамматические) |
| `reports/ui/views/SpeakingReviewView/` (новый) | страница проверки: задание (название/инструкция), исходные данные (вопросы или плеер), `SpeakingReviewForm`; роут `routes/teacher/students/$studentId/work/$workId.review.tsx` (guard как у учительского отчёта) |
| `reports/ui/widgets/SpeakingReviewForm/` (новый) | Расшифровка — `BaseRichTextEditor` (обяз., colors on); Баллы — целое 0..maxScore (BaseInputText + валидация, подсказка «от 0 до N», блокировка сохранения вне диапазона); Ошибки и Комментарий — `BaseRichTextEditor` (colors on, опц.); легенда всегда видима; «Сохранить» активен только при заполненных обязательных |
| `reports/ui/widgets/SpeakingResultSection/` (новый) | результат: инструкция, свои данные (вопросы/аудио), расшифровка/ошибки/комментарий через `BaseRichTextViewer`, легенда, баллы крупно «X / максимум» (переиспользовать `ReportSummary`) |
| `ReportDetailView.tsx` | при mechanic speaking — рендер `SpeakingResultSection` вместо items-таблицы (и ученику, и учителю); duration/errorsCount для speaking не показывать |
| `reports/ui/base/ReportsAssignmentItem/` | учитель: при status `PENDING_REVIEW` → навигация на review-роут (сейчас переход только на COMPLETED); ученик: PENDING_REVIEW → execution (там «сдано на проверку») |

Фильтр «На проверке» у учителя уже есть (`ReportsAssignmentFilters` + бэк-параметр `status`) — без изменений.

### 3.9. Frontend: цвета в rich text

- `package.json`: `@tiptap/extension-text-style` (в Tiptap 3 `TextStyle` и `Color` экспортируются из этого пакета — сверить экспорты при установке).
- `RichTextEditorCore.tsx`: новый опциональный проп `withColorPalette?: boolean` (default false): расширения `TextStyle` + `Color` и 4 кнопки палитры легенды + сброс цвета (`unsetColor`); при false — поведение и тулбар как сейчас (расшифровка аудирования не меняется).
- `BaseRichTextEditor.tsx`: прокинуть проп.
- `shared/utils/rich-text-utils.ts` + `shared/types/rich-text.ts`: `parseRichText` — whitelist += `span`, разрешённый **только** со `style="color: <один из 4 hex палитры>"` (регистр/формат нормализовать); посторонние цвета/атрибуты — span разворачивается, содержимое сохраняется. `BaseRichTextViewer` — рендер span с цветом.
- Существующий показ расшифровки (`TaskTranscript`, `ReportTaskPreview`) становится «пропускающим» цветные span — безопасно: цвета там не вводятся.

---

## 4. Шаги работ

1. **БД и модель**: миграции 019–021, `TaskMechanic` +2, `SpeakingDifficulty`, `StudentWork.difficultyName`, `WorkReview` + репозиторий; include в `db.changelog-master.yaml`.
2. **Форматы заданий**: два формат-валидатора, правки `TaskContentValidator`, снятие `@NotEmpty` c items (+ перенос «≥1 пункта» в `validateContent`), `isAssigned` += PENDING_REVIEW/NEEDS_REVISION.
3. **Сдача на проверку**: `submitForReview` + эндпоинт.
4. **Проверка учителя**: `SpeakingReviewService`/`SpeakingReviewController` + DTO + upsert + переход в COMPLETED.
5. **Отчёты**: расширение `WorkReportDetailDto`, speaking-ветки в обоих `getWorkReport` (score/maxScore из review, без `ExamScoreCalculator`).
6. **Тесты бэка**: юнит-тесты валидаторов (count/пустой context/optional transcript), `submitForReview` (переходы, guard'ы, не-speaking → 400), `SpeakingReviewService` (score вне диапазона → 400, upsert, PENDING_REVIEW→COMPLETED, чужой ученик → отказ), `getWorkReport` для speaking — по образцу существующих (`TaskServiceLockedContextTest` и др.).
7. **Фронт — банк**: типы/данные, два виджета полей, `TaskForm`, валидация, payload, гидрация, `TaskDetailView`.
8. **Фронт — ученик**: сервис/мутация сдачи, ветки и кнопка в `StudentWorkExecutionView`.
9. **Фронт — проверка и результат**: rich text colors (editor + viewer whitelist), легенда, `SpeakingReviewForm`, `SpeakingReviewView` + роут, `SpeakingResultSection`, `ReportDetailView`, навигация `ReportsAssignmentItem`.
10. **Сборки и проверки** (раздел 5).

---

## 5. Проверка

### 5.1. Backend (во временной копии)

```bash
TMP=$(mktemp -d) && cp -r backend/{pom.xml,mvnw,.mvn,src} "$TMP/"
cd "$TMP" && JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ./mvnw -q -o test -Dtest='!BackendApplicationTests'
# BackendApplicationTests.contextLoads в этом окружении падает сам по себе — не регрессия
```

### 5.2. Frontend (каждая проверка со своим Node; команды не объединять в одну цепочку)

```bash
# eslint — Node 18
export PATH=/home/daria/.nvm/versions/node/v18.20.8/bin:$PATH && npm run lint

# tsc + сборка — Node 20
export NVM_DIR=/home/daria/.nvm && . "$NVM_DIR/nvm.sh" && nvm use 20
npx tsc -b tsconfig.app.json --force   # npm run type-check сломан — не использовать
npm run build
```

### 5.3. Smoke-сценарии (UI в браузере и миграции на живой БД — проверяет пользователь)

1. Учитель: банк → EGE → дропдаун механик показывает «Устная часть: Задание 2/3»; создать оба типа (4 вопроса / аудио).
2. Редактирование после назначения: вопросы и аудио заблокированы, название/инструкция/теги редактируются; `usage` возвращает locked.
3. Ученик: экран задания (вопросы/аудио) → «Сдать на проверку» → статус «На проверке» в списке и у учителя; повторное открытие — «сдано», кнопки нет; сдавший EXPIRED/CANCELLED — 409.
4. Учитель: чип-фильтр «На проверке» находит работу → review-страница; сохранение без расшифровки/с баллом > максимума заблокировано; сохранение → статус «Выполнено», повторное открытие — правка допустима.
5. Ученик: отчёт — расшифровка, цветные ошибки, комментарий, легенда, баллы «X / 4 (5)»; у учителя на том же экране — то же.
6. Задания других типов работают как раньше (экзамен-подсчёт, расшифровка аудирования, отчёты).

---

## 6. Риски и примечания

- **`ExamScoreCalculator`**: все пути отчётов для speaking должны идти мимо него (модель `manual` → исключение). Проверить оба `getWorkReport`.
- **Лок статусов**: добавление PENDING_REVIEW/NEEDS_REVISION в `isAssigned` меняет `usage`/edit-lock глобально — сейчас эти статусы недостижимы, поэтому поведение других типов не меняется.
- **`scoring_model='manual'`** — новое значение колонки без CHECK; в UI учителя нигде не предполагается ручной пересчёт.
- **NEEDS_REVISION** на Этапе 1 не используется (переходов нет), но включён в лок содержимого.
- **README бэка** (раздел «Формат контента заданий») — дополнить speaking-форматами при сдаче (не item_type-хвостами).
- **`durationSeconds`/`errorsCount`** в отчёте speaking не показываем (у проверки нет «длительности выполнения»), поля бэка не чистим.
- Миграции применятся при следующем старте бэка; бэк у пользователя запускается из IDEA — рестарт нужен для вступления изменений.
- Этап 2 (отдельная отмашка): выбор режима при назначении, таймер HARD с серверным временем старта, «Я подготовился, начинаю» для MEDIUM, заметки LIGHT — `difficulty_name` в БД уже будет.

## 7. Критерии приёмки (ТЗ §5, Этап 1)

1. ✅ Учитель создаёт в банке «Задать вопросы» (инструкция + 4 вопроса) и «Интервью» (инструкция + аудио).
2. ✅ После назначения аудио/вопросы неизменяемы (и на период проверки).
3. ✅ Ученик видит название, инструкцию и условие; «Сдать на проверку» → «На проверке».
4. ✅ Форма проверки: расшифровка (обяз.), баллы (обяз., целые, ≤ максимума), ошибки/комментарий (опц., цветные), сохранение только при заполненных обязательных.
5. ✅ Легенда цветов видна учителю при проверке и ученику в результате.
6. ✅ Ученик после проверки видит все поля учителя с цветной разметкой + баллы «X / максимум».
7. ✅ `difficulty_name` создан в БД, не используется в UI и логике.
