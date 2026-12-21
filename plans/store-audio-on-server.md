# План: хранение аудио на сервере (upload учителем + выдача через API)

Контекст: сейчас аудио заданий живёт только как внешняя ссылка в JSONB `tasks.context` (почти всегда Google Drive), воспроизводится через серверный прокси к Drive. Нужно добавить возможность загрузить аудиофайл на диск прод-сервера и отдавать его через API с проверкой доступа. S3 и аналоги не нужны — объём данных мал. Затронуты бэкенд (Java 21, Spring Boot, Liquibase) и фронтенд (React 18 + TS, Vite, TanStack Query/Router, axios).

Порядок работ: backend → frontend. Затронутые места на фронте сразу оформлять по `frontend/FRONTEND_CODE_STYLE.md`, даже если соседний код пока не по стилю. Попутный рефакторинг — только правимых мест.

---

## 1. Текущее состояние (по разведке кода)

### 1.1. Backend

- Аудио-ссылка хранится в `tasks.context` (JSONB — `backend/src/main/java/com/aitutor/backend/entities/Task.java:108-110`): формат `{"type":"AUDIO","audioUrl":"...","transcript":"...","title":"..."}`; старые записи используют ключ `url`. Формат документирован в `backend/README.md:89-105`.
- Создание/редактирование: `POST /api/tasks`, `PUT /api/tasks/{id}` (`controllers/TaskController.java`); `context` приходит готовой JSON-строкой (`dto/task/TaskCreateRequest.java:27`), валидируется `services/task/TaskContentValidator.java:55-62` (для AUDIO требуется `url`/`audioUrl`; для MATCHING аудио + transcript обязательны). В `TaskService.update` context блокирован при активных назначениях, кроме transcript (`sameContext`, строки 482-510).
- **Upload-эндпоинтов нет вообще** (0 упоминаний `Multipart`); лимиты Spring Boot по умолчанию: 1MB файл / 10MB запрос.
- Аудио сейчас играется через прокси к Google Drive: `GET /api/audio/stream?fileId=...` (`controllers/AudioStreamController.java` + `services/audio/AudioStreamService.java`): Range/206, MIME по magic bytes (`helpers/AudioMimeDetector.java`), in-memory LRU-кэш 32 файла / 256MB. Доступ — любой аутентифицированный, без проверки владения. **Этот путь не трогаем.**
- Auth: Spring Security + JWT, роли — matchers в `configs/SecurityConfig.java:63-82` (`/tasks/**` — TEACHER; `/audio/**` попадает в `anyRequest().authenticated()`). `security/JwtAuthenticationFilter.java:34-38` уже принимает токен из `?token=` для `/api/audio/**` — нужно для `<audio>`.
- Конфиг: `application.yaml` (context-path `/api`), `app.*` читает `configs/AppConfig.java`. Миграции — Liquibase (`db/changelog/`), последняя `017-seed-exam-mechanics-2027.sql`; Hibernate `ddl-auto: validate`.
- Docker: `docker-compose.yml` — postgres + backend (`-Xmx350m`); у backend volume только логи `${LOG_PATH}`; nginx закомментирован — файлы отдаёт сам Spring.

### 1.2. Frontend (React 18 + TS)

- Ввод ссылки учителем: `task/ui/widgets/TaskForm/TaskForm.tsx:72` (state `audioUrl`) → `task/ui/widgets/TaskExamFormatFields/TaskExamFormatFields.tsx:33-45` (`BaseInputText` «URL аудио» + индикатор проверки `useAudioUrlCheck`, рядом rich-text «Расшифровка записи»).
- Сборка context: `task/utils/examFormat.ts:151-159` (`buildAudioContext` → `{type:'AUDIO', audioUrl, transcript}`) → `task/utils/buildTaskPayload.ts:98-99`. Валидация: `task/utils/validateTaskForm.ts:96` («Укажите URL аудио»). Гидрация: `task/utils/taskFormHydration.ts:78-79`.
- URL-утилиты: `shared/utils/audio-url-utils.ts` — `getGoogleDriveFileId`, `normalizeAudioUrl` (Drive share-ссылка → `uc?export=download&id=...`), `toAudioStreamUrl` (строки 50-57: Drive → `${API_BASE_URL}/audio/stream?fileId=...&token=<access из localStorage 'token:access'>`; прочие URL — как есть).
- Плеер: `shared/ui-kit/AudioPlayer/AudioPlayer.tsx:16` (src через `toAudioStreamUrl`), обёртка `task/ui/widgets/TaskListeningMaterial/`. Ученик: `student/ui/views/StudentWorkExecutionView/StudentWorkExecutionView.tsx:205-209`; учитель: `task/ui/views/TaskDetailView/TaskDetailView.tsx:131-138`.
- API-клиент: `core/api/AxiosInstance.ts` (Bearer из localStorage + общий refresh по 401) — подходит для multipart-upload как есть. **Upload-компонентов в UI-ките нет.**

### 1.3. Инфраструктура

- Прод: backend в Docker, frontend — Vercel (`app.frontend-base-url`). Решение по хранению — bind-mount `${AUDIO_HOST_DIR}:/data/audio` (см. решения ниже).

---

## 2. Решения пользователя (20.12.2026)

1. **Оба варианта аудио** — внешняя ссылка или загрузка файла. Существующие задания со ссылками работают как есть, миграции данных нет.
2. **Отдача файлов — через API** с проверкой доступа (не публичная статика).
3. **Форматы mp3, m4a, ogg, webm** (wav убран, webm добавлен — под будущую запись ученика в браузере), максимум **25 МБ** на файл — покрывает и учителя (≈10 мин mp3), и ученика (≈10 мин webm/opus ≈ 5 МБ).
4. **Прод: backend в Docker** — в `docker-compose.yml` bind-mount **`${AUDIO_HOST_DIR}:/data/audio`**, не именованный volume; путь внутри контейнера конфигурируемый.
5. **Заложить под будущую запись ученика в браузере**: в `audio_files` нейтральные `entity_type`/`entity_id` (не привязывать схему только к заданиям), сервис upload — role-agnostic (проверка роли на web-слое), cleanup — по реестру проверщиков ссылок, чтобы добавление `student_works` не требовало переписывания джобы.

---

## 3. Целевая архитектура

### 3.1. Модель данных и URL-конвенция

- Новая таблица `audio_files` (миграция `018-create-audio-files-table.sql`):
  - `id BIGSERIAL PK`, `public_id UUID NOT NULL UNIQUE`, `original_filename VARCHAR(255) NOT NULL`, `mime_type VARCHAR(64) NOT NULL`, `size_bytes BIGINT NOT NULL`, `storage_filename VARCHAR(255) NOT NULL` (имя файла на диске без пути), `created_by BIGINT NOT NULL → users.id`, `created_at TIMESTAMP NOT NULL`.
  - `entity_type VARCHAR(20)`, `entity_id BIGINT` — **nullable**. Сейчас оба `NULL` (связь через `tasks.context`); в будущем `('task', task_id)` или `('student_work', work_id)` — чтобы не мигрировать данные при добавлении ученических записей.
  - Индекс для поиска заданий по аудио: **btree по выражению** `(context->>'audioUrl')` на `tasks` — проверки равенства в cleanup и проверке прав уходят в индекс вместо full scan. (GIN пригодился бы для `@>`-запросов по jsonb; для равенства на `->>` достаточно выражения.)
- Файл на диске: `{audio.storage-path}/{public_id}.{ext}`; полный путь всегда собирается из конфига (перемещение каталога безопасно), пользовательский ввод в путь не попадает. `ext` — результат маппинга **определённого MIME** в расширение (`audio/mpeg→mp3`, `audio/mp4→m4a`, `audio/ogg→ogg`, `audio/webm→webm`), не из имени файла и не из `Content-Type` запроса.
- В `tasks.context.audioUrl` для загруженных файлов пишется **относительный** канонический URL **`/audio/files/{public_id}`** — без домена и без префикса `/api` (фронтовый `API_BASE_URL` уже содержит `/api`). Остальной формат context не меняется.
- Миграции существующих данных нет: `url` и Drive-ссылки в `audioUrl` продолжают работать через прежний `/audio/stream`.

### 3.2. Новые эндпоинты (`AudioFileController`, context-path `/api`)

| Метод и путь | Роль | Назначение |
|---|---|---|
| `POST /audio/files/upload` (multipart `file`) | TEACHER | сохранить файл → `AudioFileUploadResponse {publicId, url: "/audio/files/{publicId}", originalFilename, mimeType, sizeBytes}` |
| `GET /audio/files/{publicId}` | authenticated + проверка прав (3.3) | стриминг для `<audio>`: Range/206, `Content-Type` из БД, `Content-Disposition: inline`; токен через `?token=` — уже работает для `/audio/**` |
| `GET /audio/files/{publicId}/meta` | TEACHER | метаданные (та же DTO) — для гидрации формы редактирования |
| `DELETE /audio/files/{publicId}` | TEACHER | удалить файл, если на него не ссылается ни одно задание; если ссылается — no-op (старый URL ещё в сохранённом задании — файл удалит хук при сохранении/удалении). Нужно фронту для замены файла в форме, чтобы не копить orphan |

Проверка роли — на web-слое (matchers в `SecurityConfig`; контроллер может дублировать). В `AudioFileService` роль **не хардкодится**: сервис принимает `CustomUserDetails` и не знает про роли — позже STUDENT-upload добавляется без переписывания сервиса.

### 3.3. Права доступа на выдачу

- **TEACHER/ADMIN** — доступ ко всем файлам (банк заданий общий, `/tasks/**` тоже общий для TEACHER).
- **STUDENT** — файл доступен, только если существует назначение этого ученика на задание, у которого `context->>'audioUrl' = '/audio/files/{public_id}'` (native-запрос по jsonb + существующая таблица назначений, как в `TaskService.getAssignments`). Файл без назначения для ученика — 404.
- Matchers в `SecurityConfig`: `/audio/files/upload` и `/audio/files/*/meta` → TEACHER; `/audio/**` → `authenticated` (явный matcher вместо неявного anyRequest).

### 3.4. Жизненный цикл файлов

- **Замена аудио в форме**: при выборе нового файла фронт вызывает `DELETE /audio/files/{oldPublicId}` — заменённый файл не копится как orphan (бэк не удалит файл, на который ещё ссылается сохранённое задание, — его удалит хук).
- **Замена аудио при редактировании** (возможна только пока нет активных назначений — существующая блокировка context в `TaskService.update` не меняется): если старый `audioUrl` был серверным и стал другим — удалить старый файл (хук в `update`).
- **Удаление задания** (`TaskService.delete`): если `audioUrl` серверный — удалить файл.
- **Удаление файла — всегда с защитой от ссылок**: перед удалением проверка, что ни одна сущность не ссылается на файл (native-запрос по jsonb).
- **Гонка cleanup vs save**: перед записью серверного `audioUrl` в context (`TaskService.create/update`) проверяется, что запись `audio_files` существует **и** файл есть на диске (`Files.exists`); иначе 400 «Файл недоступен, загрузите заново».
- **Orphan cleanup**: `@Scheduled`-джоба раз в сутки удаляет записи старше **2 часов** (закрытие вкладки + возврат к форме; 24 часа — избыточно), на которые не ссылается ни одна сущность. Проверщики ссылок — **реестр стратегий по `entity_type`**: сейчас один — задания через `context->>'audioUrl'`; позже добавляется `student_works` без переписывания джобы. Проверить, включён ли `@EnableScheduling`; при отсутствии — включить.

---

## 4. Шаги работ

### ШАГ 1. Backend: конфиг, multipart-лимиты, docker-compose

| Файл | Изменение |
|---|---|
| `backend/src/main/resources/application.yaml` | `spring.servlet.multipart.max-file-size: 25MB`, `max-request-size: 30MB`; новое свойство `app.audio.storage-path` (env `AUDIO_STORAGE_PATH`, дефолт `/data/audio`) |
| `configs/AppConfig.java` | поле `audioStoragePath` (по образцу `frontendBaseUrl`) |
| `docker-compose.yml` | backend: volume `${AUDIO_HOST_DIR}:/data/audio`, env `AUDIO_STORAGE_PATH: /data/audio` |
| env-файлы — **напрямую не править** | в финальном сообщении вывести точный текст для добавления: dev (`root/.env.local`) — `AUDIO_STORAGE_PATH=./audio-data`; prod — `AUDIO_HOST_DIR=<каталог на хосте>`, `AUDIO_STORAGE_PATH=/data/audio` (в репо виден `.env.prod.local` — уточнить фактический прод-файл при сдаче). Каталог `./audio-data` добавить в `.gitignore` |

### ШАГ 2. Миграция + entity + repository

| Файл | Изменение |
|---|---|
| `db/changelog/db.changelog-master.yaml` | include `018-create-audio-files-table.sql` |
| `db/changelog/changes/018-create-audio-files-table.sql` | liquibase formatted sql (changeset + rollback по образцу `005-create-tasks-table.sql`); состав колонок — 3.1, включая nullable `entity_type`/`entity_id` и индекс по выражению `(context->>'audioUrl')` на tasks |
| `entities/AudioFile.java` | entity; `public_id` как UUID |
| `repositories/AudioFileRepository.java` | `findByPublicId`, выборка для cleanup |
| `repositories/TaskRepository.java` | native-методы по jsonb: `existsTaskReferencingAudioUrl(url)`, `findTaskIdByContextAudioUrl(url)` (`context->>'audioUrl' = :url`) |

### ШАГ 3. AudioFileService (`services/audio/AudioFileService.java`)

- **До реализации сервиса** — проверить `AudioMimeDetector` на новые форматы и дополнить при необходимости: WebM — magic bytes `1A 45 DF A3` (EBML-заголовок); M4A — `ftyp` box (байты 4–8). Иначе валидация отклонит валидные файлы (и будущую браузерную запись).
- `@PostConstruct`-инициализация: `Files.createDirectories(storagePath)` + проверка writable; fail-fast с понятным логом — иначе первый upload упадёт с `AccessDeniedException` (актуально для bind-mount на проде).
- `upload(MultipartFile, CustomUserDetails) → AudioFileUploadResponse` — **роль в сервисе не проверяется** (проверяет web-слой):
  1. явная проверка size ≤ 25 МБ (до чтения);
  2. MIME **по magic bytes** через `AudioMimeDetector`; whitelist {audio/mpeg, audio/mp4, audio/ogg, audio/webm}; MIME не из `MultipartFile.getContentType()`, расширение не из имени файла; не аудио → 400;
  3. расширение = маппинг из определённого MIME: `audio/mpeg→mp3`, `audio/mp4→m4a`, `audio/ogg→ogg`, `audio/webm→webm`; имя на диске `{UUID}.{ext}`;
  4. запись на диск **стримом** (`Files.copy(input, target)`) — НЕ буферизовать в память: у контейнера `-Xmx350m`; `IOException` при записи → **503 «Хранилище недоступно»** + лог (не 500 со стектрейсом);
  5. INSERT row; **если INSERT упал после записи файла на диск → `Files.deleteIfExists(target)`** (иначе orphan без строки в БД, который cleanup не найдёт);
  6. INFO-лог (publicId, size, mime, user) → DTO.
- `resolveForPlayback(publicId, userDetails) → (path, mime)` — с проверкой прав (3.3): STUDENT → `TaskRepository.findTaskIdByContextAudioUrl` + проверка назначения ученика; TEACHER/ADMIN → ok; ничего не найдено → 404.
- `getMeta(publicId) → AudioFileUploadResponse`.
- `deleteByPublicId(publicId)` — проверка «на файл не ссылается ни одна сущность» (реестр проверщиков, 3.4), затем delete row + `Files.deleteIfExists` (best-effort); INFO-лог.
- `cleanupOrphans()` — `@Scheduled` (раз в сутки, TTL 2 часа): выборка старше TTL, для каждой — проверщики из реестра по `entity_type` (сейчас только задания: native `NOT EXISTS (SELECT 1 FROM tasks t WHERE t.context->>'audioUrl' = '/audio/files/' || a.public_id::text)`); INFO-лог с числом удалённых; **WARN, если строка найдена, а файла на диске нет**.
- helper `helpers/AudioFileUrls.java` (или аналог): собрать/распарсить `/audio/files/{publicId}` — используется в шагах 4-5.

### ШАГ 4. AudioFileController + SecurityConfig + ошибки

| Файл | Изменение |
|---|---|
| `controllers/AudioFileController.java` | четыре эндпоинта из 3.2; `@AuthenticationPrincipal CustomUserDetails`; проверка роли upload/meta/delete на этом слое (сервис role-agnostic); стриминг по образцу `AudioStreamService`: Range → 206, **на 200-ответе тоже `Accept-Ranges: bytes` + `Content-Length`** (иначе перемотка в `<audio>` не работает), `Cache-Control: private, no-store` (файл отдаётся с токеном в URL — не кэшировать браузером/прокси), Content-Type из БД, inline; при удобстве — вынести общий Range-helper, но не обязательно |
| `configs/SecurityConfig.java` | matchers из 3.3 (+ `DELETE /audio/files/*` → TEACHER) |
| пакет `exceptions` | обработчик `MaxUploadSizeExceededException` → 400 «Файл больше 25 МБ»; маппинг storage-`IOException` → 503 «Хранилище недоступно» (к существующему глобальному handler'у); ERROR-лог в обработчиках |

### ШАГ 5. Интеграция с TaskService / валидатором

| Файл | Изменение |
|---|---|
| `services/task/TaskContentValidator.java` | скорее всего **без изменений** (серверный URL удовлетворяет проверке «есть url/audioUrl») — убедиться тестом, что context с `/audio/files/...` проходит, включая обязательность аудио для MATCHING |
| `services/task/TaskService.java` | `create`/`update`: **перед записью серверного `audioUrl` в context** — проверка, что запись `audio_files` существует и файл есть на диске; иначе 400 «Файл недоступен, загрузите заново» (гонка с cleanup); `update`: если старый `audioUrl` серверный и изменился — `audioFileService.deleteByPublicId` (защита от ссылок внутри); `delete`: удалить связанный файл (3.4); блокировку context при активных назначениях не менять |
| grep по `exam_mechanics.format_rules` | убедиться, что аудио-URL там (если есть) не требует отдельной выдачи (TEACHER-сценарий покрыт; STUDENT получает аудио только через context своего задания) |

### ШАГ 6. Frontend: утилиты, типы, сервис

| Файл | Изменение |
|---|---|
| `shared/utils/audio-url-utils.ts` | `isServerAudioUrl(url)` (`startsWith('/audio/files/')`); `toAudioStreamUrl`: серверный → `${API_BASE_URL}${url}${token}`; `normalizeAudioUrl`: серверный — как есть, без Drive-нормализации |
| `task/types` | `AudioFileUploadResponse {publicId, url, originalFilename, mimeType, sizeBytes}` |
| `task/services/AudioFilesService.ts` | `upload(file, onProgress)` — `FormData` → `api.post('/audio/files/upload', formData, { onUploadProgress })` (Bearer/refresh уже в instance); `getMeta(publicId)` |

### ШАГ 7. Frontend: поле загрузки в форме задания

| Файл | Изменение |
|---|---|
| новый виджет `task/ui/widgets/AudioUploadField/` | `input type=file` (accept `.mp3,.m4a,.ogg,.webm`), клиентская валидация (расширение + ≤25 МБ, понятные сообщения об ошибке), загрузка с прогрессом (%), состояние «загружено» (имя/размер, кнопки «Заменить» / «Убрать файл»), состояние ошибки с повтором; **при «Заменить»: после успешного аплоада нового файла вызвать `DELETE` старого серверного URL** (бэк сам не удалит файл, на который ещё ссылается сохранённое задание) |
| `task/ui/widgets/TaskExamFormatFields/TaskExamFormatFields.tsx` | переключатель источника «Ссылка \| Файл»; режим «Ссылка» — текущий `BaseInputText` без изменений; режим «Файл» — `AudioUploadField` |
| `task/ui/widgets/TaskForm/TaskForm.tsx` | state `audioSource: 'link' \| 'file'`; при аплоаде `audioUrl = resp.url`; гидрация: `audioSource = isServerAudioUrl(audioUrl) ? 'file' : 'link'` |
| `task/utils/validateTaskForm.ts` | текст ошибки «Укажите URL аудио» → «Добавьте аудио: ссылку или файл» (логика не меняется — `audioUrl` непуст) |
| гидрация meta | в режиме «Файл» при редактировании `AudioUploadField` лениво тянет `getMeta(publicId)` для показа имени/размера (ошибку игнорировать — показывать «Загруженный файл») |

Без изменений: `AudioPlayer`, `TaskListeningMaterial`, `StudentWorkExecutionView`, `TaskDetailView`, `useAudioUrlCheck` (проверка идёт через `toAudioStreamUrl` — серверный URL проверится с токеном), `buildAudioContext`/`buildTaskPayload`.

### ШАГ 8. Проверки и smoke

См. раздел 5.

---

## 5. Проверка

### 5.1. Backend (во временной копии — бэк часто запущен из IDEA, чтобы не перезаписывать `target/classes`)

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

### 5.3. Smoke-сценарии (UI в браузере пользователь проверяет сам — довести код и сборку до конца)

1. Учитель: создать MATCHING-задание с загруженным mp3 → сохранить → детальная view: плеер играет, перемотка (Range) работает, 200-ответ содержит `Accept-Ranges: bytes`.
2. Загрузка webm (например, запись из браузера) — валидация пропускает, файл играет, MIME/расширение определены детектором, а не клиентом.
3. Редактирование: заменить файл на другой → сохранить → старый файл исчез с диска и из `audio_files` (хук в update).
4. Замена файла в форме **без сохранения**: старый серверный файл удаляется сразу через `DELETE` (бэк не удалит файл, на который ссылается сохранённое задание) — orphan не копятся.
5. Редактирование при активных назначениях: context заблокирован, как сейчас.
6. Ученик: назначенное задание играет; запрос без токена → 401; аудио задания, которое ему не назначено → 404.
7. Прежний сценарий: задание с Google Drive-ссылкой играет как раньше.
8. Удаление задания с загруженным файлом → файл удалён с диска и из БД.
9. docker-compose с bind-mount: загруженный файл появляется в `${AUDIO_HOST_DIR}` на хосте; при недоступном каталоге бэк падает на старте с понятным логом (fail-fast).
10. Cleanup: загрузить файл, задание не сохранить → джоба удаляет запись старше 2 часов (или вручную вызвать cleanup); WARN в логе, если строка есть, а файла на диске нет.
11. Гонка cleanup vs save: подставить в форму `audioUrl` удалённого файла (или уменьшить TTL) → сохранение даёт 400 «Файл недоступен, загрузите заново», а не битое задание.

---

## 6. Риски и примечания

- **Память контейнера 350MB** — строго стримить upload на диск; LRU-кэш Drive-сервиса не трогать.
- **Лимит запроса 30MB** — превышение ловится `MaxUploadSizeExceededException` → понятная 400.
- **Токен в query** для `<audio>` — существующий паттерн (`JwtAuthenticationFilter`), в этой фиче не меняем.
- **Бэкапы** `${AUDIO_HOST_DIR}` на проде — ручная ops-задача вне объёма фичи (напомнить пользователю).
- **CORS** — upload идёт через тот же `/api` и существующий CORS-конфиг (`app.frontend-base-url`), изменений не требуется.
- **Liquibase**-ченджсет применится и на dev, и на prod при следующем запуске бэка; изменения бэка у пользователя (IDEA) вступают только после рестарта — напомнить.
- **Filename safety**: имя на диске строится только из UUID + whitelist-расширения; `original_filename` хранится только в БД.

## 7. UX-решения, принятые по умолчанию (поменять легко при ревью)

1. Переключение «Ссылка → Файл» (и обратно) очищает `audioUrl`, если текущее значение принадлежит другому режиму — чтобы не было двух «активных» аудио.
2. «Убрать файл» очищает `audioUrl` и возвращает режим «Ссылка» с пустым полем.
3. Пока upload идёт, `audioUrl` пуст → сохранение блокируется общей валидацией («Добавьте аудио: ссылку или файл»).
4. Файл загружается сразу при выборе (не при сохранении задания) — мгновенная проверка «Ссылка работает» через `useAudioUrlCheck` и preview; несохранённые файлы чистит суточная джоба (TTL 2 часа), а заменённые в форме фронт удаляет сразу через `DELETE`.

---

## 8. Как реализовано (20.12.2026) — отличия от плана выше

Разделы 1–7 остаются как согласованы; здесь только расхождения с ними.

### 8.1. Поведение

1. **Удаление задания и файл (решение пользователя в ходе работы).** Удаление задания мягкое, а работы учеников по нему остаются доступны, поэтому файл удаляется, только если по заданию нет работ учеников; иначе аудио продолжает играть в работах и истории. «Живая ссылка» на файл — действующее задание либо удалённое, по которому остались работы. Доступ ученика к файлу не зависит от удаления задания. Пункт 5.3.8 читается как «файл удалён, если у задания нет работ».
2. **Гонка cleanup ↔ сохранение закрыта с двух сторон** блокировкой строки `audio_files` (`findByPublicIdForUpdate`): и проверка при сохранении (`assertAvailable`), и удаление (`deleteIfUnreferenced`) берут её, поэтому не выполняются одновременно.
3. **Cleanup**: ссылки собираются одним запросом на источник (`AudioReferenceChecker.findReferencedUrls`), а не по запросу на файл; удаление идёт через прокси сервиса в своей транзакции (`AudioOrphanCleanupJob`). Реестр проверщиков — все бины `AudioReferenceChecker`.
4. **Стриминг** пишется прямо в `HttpServletResponse` (синхронно, без async-таймаута); заголовки ставятся после успешного открытия файла, чтобы ошибка диска уходила как 503 с JSON-телом.
5. **Право на загрузку, метаданные и удаление** — матчерами `SecurityConfig` (так в проекте устроены все роли); сервис загрузки роль не проверяет. Для STUDENT-upload позже достаточно расширить матчер.
6. Серверный URL в старом ключе `url` или с битым id → 400 (поиск ссылок идёт строго по `audioUrl`).
7. UX-пункт 7.3: пока файл грузится, сохранение блокируется не общей валидацией, а отдельной подсказкой «Сохранение недоступно: дождитесь загрузки файла».

### 8.2. Фронтенд — размещение по `FRONTEND_CODE_STYLE.md` (не как в шагах 6–7)

- Инфраструктура загрузки универсальна и не зависит от домена → `shared/`: `types/audio-file.ts`, `data/audio-file.ts`, `utils/audio-file.ts`, `services/AudioFileService.ts`, `hooks/useAudioFileUpload.ts`, `ui-kit/BaseAudioUpload/` (в плане был `task/ui/widgets/AudioUploadField/`).
- В `task/` остались переключатель источника в `TaskExamFormatFields` и `utils/audio-source.ts`.
- Затронутые файлы `task/` доведены до гайда: типы формы и пропсов вынесены в `task/types/forms.ts` и `task/types/ui/task-form.ts` (раньше — в хуке и `.tsx`), `useCreateTask` / `useUpdateTask` разнесены по файлам, barrel `task/types/ui` стал чистым `export *`, создан barrel `task/services`, дополнен barrel `teacher/hooks`, импорты — через barrel либо с расширением, удалены неиспользуемые правила SCSS.

### 8.3. Проверено

- Бэкенд: компиляция и 71 юнит-тест (включая новые — права доступа, Range, удаление файла, хуки `TaskService`) во временной копии на JDK 21.
- Фронтенд: `tsc -b --force`, ESLint, `vite build` — без ошибок.
- Не проверялось (пользователь делает сам): миграция 018 и native-SQL на живой базе, браузерные сценарии из 5.3.
