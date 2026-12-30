# AI Tutor Platform — Backend

Java 21 · Spring Boot · Maven · PostgreSQL · Liquibase.

## Формат контента заданий (task_items.content и tasks.context)

Задание (`tasks`) состоит из пунктов (`task_items`). Контент пункта хранится в JSONB-колонке `content`,
общий материал задания — в `tasks.context`. Структура **строго фиксирована** и проверяется на бэкенде
(`TaskContentValidator`): неизвестные поля и некорректные значения отклоняются с `400 Bad Request`.

Порядок пунктов фиксируется один раз при сохранении (в том порядке, в котором учитель ввёл задание)
и далее нигде не меняется. Отдельное поле `position` через интерфейс не редактируется.

### Поддерживаемые типы пунктов (item_type)

| Тип | prompt | correctAnswer | content |
|---|---|---|---|
| `WORD_FORMATION` | обязателен, содержит пропуск `___` | обязателен | опционально: `{base, explanation}` |
| `GAP_FILL` | обязателен, содержит пропуск `___` | обязателен | опционально: `{options[], explanation}` |
| `TFNS` | обязателен — текст утверждения | обязателен: `TRUE` / `FALSE` / `NOT STATED` | опционально: `{explanation}` |
| `MATCHING` | опционален (подсказка) | **не используется** | **обязателен**: `{left_label, right_label, explanation?}` |

> Для TFNS и MATCHING задание **обязано** иметь материал в `tasks.context` (см. ниже).

### WORD_FORMATION (словообразование)

Учитель вводит предложение целиком, слово в скобках — база для преобразования; ответ — под номером.

```json
{
  "itemType": "WORD_FORMATION",
  "prompt": "She is a very ___ (KIND) person.",
  "correctAnswer": "KINDNESS",
  "content": "{\"base\": \"KIND\", \"explanation\": \"Суффикс -ness образует существительное\"}"
}
```

Поля `content`: `base` — обязательная непустая строка (слово из скобок), `explanation` — необязательная строка.

### GAP_FILL (грамматический пропуск, опционально с выбором из опций)

```json
{
  "itemType": "GAP_FILL",
  "prompt": "He ___ (go) to school every day.",
  "correctAnswer": "GOES",
  "content": "{\"options\": [\"GO\", \"GOES\", \"WENT\"], \"explanation\": \"Present Simple, 3-е лицо\"}"
}
```

Поля `content`: `options` — необязательный непустой массив строк (список-подсказка: отображается в превью
и задании через слэш после prompt, на проверку ответа НЕ влияет),
`explanation` — необязательная строка.

Проверка ответов WORD_FORMATION и GAP_FILL — детерминированная (ExactMatchChecker): trim + регистронезависимое
сравнение с `correctAnswer`. LLM не проверяет, а оценивает/анализирует ответ — получает и `correctAnswer`, и `options`.

### TFNS (True / False / Not stated)

Материал (текст или аудио) лежит в `tasks.context`, каждое утверждение — отдельный пункт, текст утверждения — в `prompt`.

```json
{
  "itemType": "TFNS",
  "prompt": "The author travelled to Italy by train.",
  "correctAnswer": "NOT STATED",
  "content": null
}
```

`correctAnswer` — только `TRUE`, `FALSE` или `NOT STATED` (регистр не важен, нормализуется).

### MATCHING (соединение заголовков/фрагментов)

**Одна пара = один пункт** (это даёт статистику по каждому соединению). Правильная пара хранится в `content`.

```json
{
  "itemType": "MATCHING",
  "prompt": null,
  "correctAnswer": null,
  "content": "{\"left_label\": \"1. A difficult start\", \"right_label\": \"C. The journey began with a breakdown\"}"
}
```

Левые части берутся учителем из `content.left_label`, правые (перемешанные) — из всех пар задания.
`correctAnswer` для matching запрещён (эталон — сама пара).

### tasks.context (общий материал задания)

Обязателен, если в задании есть хотя бы один пункт TFNS или MATCHING. Формат:

```json
{ "type": "TEXT",  "title": "A Journey by Train", "text": "Полный текст материала..." }
```

```json
{ "type": "AUDIO", "title": "Listening 1", "url": "https://.../track.mp3" }
```

* `type` — `"TEXT"` или `"AUDIO"` (обязательно);
* для `TEXT` обязателен непустой `text`, опционален `title`;
* для `AUDIO` обязателен непустой `audioUrl` (у старых данных — `url`), опциональны `title` и `transcript`.

#### Аудио, загруженное на сервер

Кроме внешней ссылки, аудио можно загрузить на сервер — тогда в `audioUrl` пишется относительный URL файла:

```json
{ "type": "AUDIO", "audioUrl": "/audio/files/3f2c9a1e-5a3b-4c7d-9e1f-2b3c4d5e6f70", "transcript": "<p>Расшифровка…</p>" }
```

| Метод и путь | Кто | Что делает |
|---|---|---|
| `POST /api/audio/files/upload` (multipart, поле `file`) | TEACHER | сохраняет файл, возвращает `{publicId, url, originalFilename, mimeType, sizeBytes}` |
| `GET /api/audio/files/{publicId}` | аутентифицированный | отдаёт файл плееру, `Range` → 206; ученику доступно только аудио назначенного ему задания |
| `GET /api/audio/files/{publicId}/meta` | TEACHER | метаданные файла (имя, размер, MIME) |
| `DELETE /api/audio/files/{publicId}` | TEACHER | 204; файл, на который ссылается сохранённое задание, не удаляется |

* Форматы — MP3 / M4A / OGG / WebM, до 25 МБ. Формат определяется по содержимому файла (magic bytes),
  а не по имени или `Content-Type`; от него берётся расширение файла на диске.
* Файлы лежат на диске (`app.audio.storage-path`, записи в таблице `audio_files`). В прод-контейнере
  каталог пробрасывается bind-mount'ом (`AUDIO_HOST_DIR`).
* При сохранении задания файл проверяется (запись в БД + файл на диске), иначе 400: пока форма была
  открыта, файл мог удалить очистка.
* Файл без живых ссылок (загружен, но задание не сохранено) удаляется суточной задачей через
  `app.audio.orphan-ttl` (по умолчанию 2 часа).
* При замене аудио в задании старый файл удаляется. При удалении задания файл удаляется, только если
  по заданию нет работ учеников — иначе аудио продолжает играть в работах и истории учеников.

Для заданий без материала (чистый word formation / gap fill) `context = null`.

### Превью в списке банка заданий

При создании/обновлении задания бэкенд генерирует и сохраняет `tasks.preview_text`:
первые до 3 пунктов — предложения с `___` (WORD_FORMATION/GAP_FILL), утверждения (TFNS)
или левые части пар (MATCHING), каждая строка обрезается до 120 символов.
В лёгком списке (`GET /api/tasks`) отдаётся только мета: `publicId`, `name`, `previewText`,
`isMixed`, топики, типы заданий, число пунктов — без контента. Полный контент — в `GET /api/tasks/{id}`.

## Формат контента урока (lessons.content)

Контент секций урока — один JSON-документ в колонке `lessons.content` (миграция 038) по образцу
`tasks.context`. NULL — контент ещё не собран (старые хардкод-уроки до пересборки в конструкторе).
Стиль оформления — отдельная колонка `lessons.style` (`CASUAL` | `NEW_YEAR`), а не поле документа.

```json
{ "version": 1, "sections": [ { "type": "WARM_UP", "questions": [ ... ] }, ... ] }
```

* `version` — обязательный номер формата (пока только 1);
* `sections` — упорядоченный массив секций; порядок значим: секция WORD_BANK действует
  на следующий за ней gap-текст, лексический gap-текст (BANK) обязан иметь банк перед собой;
* `title` у каждой секции — необязательная подпись заголовка блока;
* ссылки на банк заданий и блоки теории проверяются на уровне сервиса (`LessonService`).

### Секции

| `type` | Поля | Заметки |
|---|---|---|
| `WARM_UP`, `OPEN_QUESTIONS` | `questions[] { question, followUp? }` | вопрос обязателен, followUp — нет |
| `WORD_BANK` | `instruction`, `entries[] { word, transcription?, translation? }`, `isPinned?` | isPinned — sticky-блок, как в уроке 2 |
| `VOCAB_MATCHING` | `instruction`, `situations[] { label, text, question }`, `answers[]` | answers — ключ для учителя, по ответу на ситуацию, в UI не выводится |
| `GAP_TEXT` | `textInstruction`, `bankInstruction?`, `paragraphs[]`, `gaps[] { id, kind, answers[] }` | kind — `VERB` (грамматический) или `BANK` (лексический); пропуски в абзацах — маркеры `{[gapId]}` или `{[gapId|подсказка]}`; каждый маркер обязан ссылаться на описанный пропуск и наоборот |
| `ILLUSTRATION` | `imageUrl`, `caption?` | картинка-иллюстрация в любом месте урока |
| `AUDIO` | `audioUrl`, `transcript?` | transcript — массив абзацев |
| `TRUE_FALSE` | `instruction`, `statements[] { id, text }`, `answers { id: { isTrue } }` | ответы — ровно на каждое утверждение, ключи id должны совпадать |
| `SPEAKING_TASK` | `instruction`, `steps[] { label, text, hintWords[] }` | финальное speaking-задание со шагами |
| `THEORY` | `grammarTypeIds[]`, `items[] { theoryId, theoryText, theoryImages[] }` или `{ staticTopicId }` | ссылка на блоки библиотеки `theory_blocks` по грам-типу; можно несколько (выбор картинками); снимки блоков дописывает сервис при сохранении |
| `TENSES_TABLE` | `cells[] { axis, aspect, droppable, highlighted }`, `sentences[] { id, text, emphasis? }`, `answers { id: { axis, aspect } }` | фиксированная сетка: ровно 12 ячеек PAST/PRESENT/FUTURE × SIMPLE/CONTINUOUS/PERFECT/PERFECT_CONTINUOUS; заголовки и цвета ячеек — пресет рендерера; учитель задаёт только drop-таргеты и подсветку; у каждого предложения ровно один ответ на droppable-ячейку |
| `TASKS` | `taskIds[]` | id заданий банка текущей БД (существование проверяет сервис) |

Ответы упражнений (`answers` VOCAB_MATCHING/TRUE_FALSE/TENSES_TABLE, `answers[]` gap-пропусков)
едут в контенте и ученику — проверка ответов живёт на фронте, как в текущих статичных уроках;
скрытие ответов для ученика — отдельный будущий шаг.

### Эндпоинты

| Метод и путь | Кто | Что делает |
|---|---|---|
| `POST /api/teacher/lessons` | TEACHER/ADMIN | создание урока; `style` и `content` необязательны |
| `PUT /api/teacher/lessons/{id}` | TEACHER/ADMIN | мета + контент; слаг и курс не меняются |
| `DELETE /api/teacher/lessons/{id}` | TEACHER/ADMIN | soft-delete |
| `GET /api/catalog/courses`, `GET /api/catalog/lessons/{slug}` | аутентифицированный | каталог; в списке уроков — `style` и `hasContent`, в детали урока — полный `content` |
| `GET/POST /api/theory`, `PUT/DELETE /api/theory/{id}` | TEACHER | библиотека блоков теории: общая для всех учителей (видят все, правит владелец, в DTO `isOwned`); блок = грамматический тип (task_types, как у заданий) + картинки (обязательна минимум одна, миграция 042: images JSONB-массив) + описание (опционально); названия нет (колонка title nullable, миграция 041) |

## Две классификации: ItemType (код) и TaskType (справочник БД)В системе сознательно два независимых понятия «типа»:

* **`ItemType`** (enum в коде, `enums/ItemType.java`) — **механика упражнения**, то есть как
  ученик взаимодействует с пунктом: `WORD_FORMATION`, `GAP_FILL`, `TFNS`, `MATCHING`.
  Жёстко зашит в код, потому что определяет формат JSON в `task_items.content` и логику
  проверки ответа. Новые механики добавляются только разработкой (новый enum + валидатор +
  рендер на фронте), а не учителем через UI.
* **`TaskType`** (таблица `task_types` в БД) — **учебная категория/предметное содержание**
  задания: «Present Simple», «Present Continuous», «Possessive Case», «Word Formation» и т.п.
  Справочник пополняет учитель, у типов есть `is_active`; связь с заданием many-to-many
  (`task_task_types`). Именно по ним работает фильтр строгого/расширенного поиска
  (`isMixed`).

Связи «один в один» между ними нет и быть не должно: задание по теме «Present Simple»
(`TaskType`) может состоять из пунктов разных механик (`ItemType`: GAP_FILL + WORD_FORMATION),
а механика GAP_FILL используется во множестве грамматических `TaskType`.

Правило ведения справочника: названия `TaskType` не должны дублировать названия механик
без необходимости («GAP_FILL» как тип задания — плохая идея; «Present Simple» — хорошая).
Если понадобится точная статистика «какой учебный тип в какой механике встречается»,
позже можно добавить в `task_types` колонку-подсказку `linked_item_type` — сейчас она
намеренно отсутствует.

