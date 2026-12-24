# План: единый источник истины по сессии на фронте

Дата: 2026-12-22. Статус: **реализован и проверен сборкой 2026-12-22** (раздел 8), живой прогон в деве — за пользователем.
Диагностика в этой же сессии; воспроизведение на проде подтверждено пользователем.

## 1. Проблема

На проде и в деве пользователя выкидывает на страницу входа при клиентской
навигации (сабмит «Создать задание», клик по «Банк заданий» в меню), хотя
refresh-токен валиден и сессия на сервере жива. Задание при этом создаётся.

## 2. Диагноз (подтверждён)

Access-токен живёт 15 минут, обновления по таймеру нет. Обновление токенов
происходит в двух несвязанных местах, и после него **копия сессии в памяти
устаревает**:

1. Axios-интерцептор при 401 (`frontend/src/core/api/AxiosInstance.ts:89-111`)
   вызывает `/auth/refresh`, пишет новую пару **только в localStorage**
   (`persistTokens`, строки 41-48). `AuthService.token` в памяти не обновляется.
2. Guard'ы трёх роутов банка проверяют `AuthService.isAuthenticated`
   (`AuthService.ts:88-91`), а тот смотрит на `expires` из памяти:
   - `frontend/src/routes/tasks-bank/index.tsx:8-10`
   - `frontend/src/routes/tasks-bank/$publicId.tsx:9-11`
   - `frontend/src/routes/tasks-bank/edit.$publicId.tsx:15-17`
3. Синхронизацию памяти со storage делает только `checkSession()` в лоадере
   корневого роута (`frontend/src/routes/__root.tsx:11`), а корневой лоадер
   TanStack Router **не перезапускается при клиентских переходах** (проверено
   тестом на реальном роутере 1.171: 1 вызов при загрузке, 0 при навигациях).

Итог: любая навигация в банк/карточку/редактирование спустя 15 минут жизни
SPA-сессии даёт `isAuthenticated === false` → redirect на `/auth/login`.
Подтверждение пользователя: после выкидывания пароль вводился заново (скрипт
в консоли показал свежий токен с `issuedMinAgo: 0.2` — часы браузера и сервера
синхронны, расхождение часов исключено), созданное задание появилось в банке —
сохранение прошло до выкидывания.

Дополнительные следствия той же причины:
- параллельные refresh (`AuthService.refreshToken` и интерцептор не знают друг
  о друге, ротация на бэке одноразовая — `RefreshTokenService.rotateRefreshToken`)
  дают второму каналу 401 и стирают сессию;
- любая ошибка `/auth/refresh` (обрыв сети, недоступный бэк на деплое) стирает
  токены (`AxiosInstance.ts:74-78`).

## 3. Цель

Один источник истины по сессии — **AuthService**. Только он читает/пишет
токены; AxiosInstance делегирует; guard'ы используют общий async-чек.

Решения пользователя (2026-12-22):
- владелец сессии — AuthService (не «localStorage как источник истины»);
- guard'ы — общий async-чек `ensureSession()`, не «убрать guard'ы и полагаться
  на 401».

## 4. Изменения

### 4.1 AuthService — единственный владелец (`frontend/src/auth/services/AuthService.ts`)

- Ключи localStorage (`token:access`, `token:refresh`, `token:expires`,
  `token:role`) и `auth:error` остаются константами AuthService; экспортировать
  наружу не нужно — внешний код работает только через методы.
- Каждое чтение токена синхронизируется с storage (уже есть `syncFromStorage`,
  строка 28 — вызывать его из `isAuthenticated`, `getUserId`, `getUserRole`,
  `hasTeacherAccess` вместо разового `init`).
- `isAuthenticated` надёжнее: после синка сверять и `expires`, и JWT `exp`
  (логика уже есть в приватном `hasValidSession`, строка 102 — использовать её).
- Новый **`ensureSession(): Promise<boolean>`** — единая точка проверки для
  лоадеров:
  1. `syncFromStorage()`;
  2. сессия жива (по `expires` или JWT `exp`) → превентивный refresh, если до
     `exp` меньше 2 минут (как в `checkSession`, строка 202) → `true`;
  3. иначе `refreshToken()` → при успехе `true`, при неудаче `clearTokens()` +
     `false`.
- `refreshToken()` (строка 219) — дедупликация: общий `refreshPromise`
  (переезжает из `AxiosInstance.ts:58`); параллельные вызовы ждут одно
  обновление. Запрос идёт через чистый клиент без интерцепторов (экземпляр
  `authApi` переезжает сюда либо создаётся внутри AuthService).
- `setToken`/`removeToken` — единственные писатели storage; их вызывает и
  интерцептор через публичные методы (см. 4.2).
- `checkSession()` оставляем как тонкий алиас `ensureSession()` либо удаляем
  после замены единственного вызова в `__root.tsx`.

### 4.2 AxiosInstance — делегирование (`frontend/src/core/api/AxiosInstance.ts`)

- Request-интерцептор (строки 16-22): access берётся через публичный геттер
  AuthService (например `AuthService.getAccessToken()`), не из localStorage.
- Response-интерцептор на 401 (строки 89-111): вместо своего `refreshTokens()`
  вызывает `AuthService.refreshToken()` (уже с дедупом); при успехе повторяет
  запрос — request-интерцептор сам подставит новый access.
- Удалить локальные `ACCESS_KEY`/`REFRESH_KEY`/`EXPIRES_KEY`, `persistTokens`,
  `clearTokens`, `refreshPromise`, `authApi`, `refreshTokens` — всё переезжает
  в AuthService.
- `token:role` после refresh продолжает сохраняться (persist внутри `setToken`).

### 4.3 Guard'ы роутов — общий async-чек

- `tasks-bank/index.tsx`, `$publicId.tsx`, `edit.$publicId.tsx`: лоадер
  `async`, вместо `if (!AuthService.isAuthenticated)` →
  `if (!(await AuthService.ensureSession())) throw redirect({ to: '/auth/login' })`,
  затем существующая проверка `hasTeacherAccess()` (она тоже после синка будет
  читать актуальные данные).
- `__root.tsx:11`: `checkSession()` → `ensureSession()`; логика редиректов
  не меняется.
- `tasks-bank/create.tsx`, `topics.tsx`, `grammar-types.tsx` — проверяют только
  роль, не трогаем (async-чек сессии им не нужен: на этих страницах нет
  выбрасывания).

### 4.4 Попутные читатели токена

- `frontend/src/shared/utils/audio-url-utils.ts:73` читает `token:access`
  напрямую из localStorage — перевести на `AuthService.getAccessToken()`
  (свежий access после refresh в памяти; поведение для `<audio>` не меняется).
- Прямых читателей `token:*` больше не остаётся (проверено grep по `src`:
  AxiosInstance, AuthService, audio-url-utils — только они).

### 4.5 Что остаётся за рамками (не в этом плане)

- Бэкенд: парсинг токена в `JwtAuthenticationFilter.java:45` вне try/catch
  (финальный 401 приходит окольным путём) — отдельно, поведение клиента не
  меняет.
- Кросс-табовая гонка ротации refresh (две вкладки обновляются одновременно —
  вторая получает 401 на уже ротированный токен). Внутри вкладки гонку снимает
  дедуп; между вкладками — известное ограничение, можно позже закрыть через
  `storage`-событие/BroadcastChannel. Не входит в этот план.

## 5. Тесты (Vitest, конвенции — FRONTEND_CODE_STYLE.md §11, конфиг `vitest.config.ts`)

- **AuthService** (`src/__tests__/`):
  - `ensureSession` при живой сессии → true без запросов;
  - при протухшем access и валидном refresh → refresh, true, storage обновлён;
  - при невалидном refresh → false, токены стёрты;
  - дедуп: два параллельных `ensureSession`/`refreshToken` → один POST
    `/auth/refresh`;
  - память синхронизируется со storage, изменённым «снаружи» (эмуляция записи
    вторым модулем).
- **AxiosInstance**: 401 на обычном запросе → refresh → retry с новым access;
  401 на `/auth/*` не триггерит refresh; неудачный refresh → reject исходной
  ошибки.
- **Guard'ы**: мок AuthService — redirect на `/auth/login` при `ensureSession()
  === false`, проход при `true`.
- jsdom включать первой строкой файла `// @vitest-environment jsdom` (нужен
  localStorage).

## 6. Проверки перед сдачей (по build-tooling-quirks)

1. eslint: `export PATH=/home/daria/.nvm/versions/node/v18.20.8/bin:$PATH`
   → `npx eslint src` (Node 18).
2. Типы: `npx tsc -b tsconfig.app.json --force` (Node 20 из nvm;
   `npm run type-check` сломан и ничего не проверяет).
3. Тесты: `npm run test` (vitest, Node 20).
4. Сборка: `npm run build` (Node 20; отдельно от eslint-команды).
5. Код выхода после пайпа недостоверен — каждый шаг с редиректом вывода в
   лог и явным `echo $?`.

## 7. Порядок работ

1. AuthService: синк при каждом чтении + `ensureSession` + дедуп refresh
   (+ тесты).
2. AxiosInstance: делегирование, удаление дублей (+ тесты).
3. Guard'ы трёх роутов и `__root.tsx` на `ensureSession` (+ тесты guard'ов).
4. `audio-url-utils` → `getAccessToken()`.
5. Проверки из §6, скретч-прогон в деве пользователем (сценарий: форма >15 мин
   → сабмит → остаёмся в банке без перелогина).

Пользователь проверяет в живых системах сам ([[user-does-browser-check-herself]]) —
довести до зелёных проверок сборки и остановиться.

## 8. Как реализовано (2026-12-22)

Все шаги §7 выполнены, без правок бэкенда. Изменённые файлы:

- `frontend/src/auth/services/AuthService.ts` — переписан:
  - единственный владелец ключей `token:*` в localStorage; каждое чтение
    (`getAccessToken`, `getUserId`, `isAuthenticated`, `getUserRole`) идёт через
    `syncFromStorage()`;
  - `isAuthenticated` теперь синк + сверка и `expires`, и JWT `exp` (бывшая
    приватная `hasValidSession` вызывается после синка);
  - новый `ensureSession(): Promise<boolean>` — единая async-проверка для
    лоадеров: синк → при мёртвом access refresh, при живом с `exp` ближе 2 минут
    — превентивный refresh; при провале refresh токены очищаются;
  - `refreshToken()` с дедупликацией: общий `refreshPromise`, параллельные
    вызовы ждут одно обновление; при провале токены НЕ стирает (это делает
    только `ensureSession`) — сетевой сбой refresh больше не выкидывает
    пользователя мгновенно;
  - `authApi` (чистый axios-клиент без 401-интерцептора) переехал сюда из
    AxiosInstance — разорван потенциальный цикл импортов; все auth-запросы
    (`signup`, `login`, `forgotPassword`, `resetPassword`, `refresh`, `logout`)
    идут через него; `logout` добавляет Authorization заголовок через
    `buildAuthHeaders()` (раньше шёл через api-клиент с интерцептором).
- `frontend/src/core/api/AxiosInstance.ts` — только два интерцептора:
  request берёт access через `AuthService.getAccessToken()`, response-401
  вызывает `AuthService.refreshToken()` и повторяет запрос; дублирующий код
  (`persistTokens`, `clearTokens`, `refreshPromise`, `authApi`, `refreshTokens`,
  локальные ключи) удалён.
- Guard'ы `tasks-bank/index.tsx`, `$publicId.tsx`, `edit.$publicId.tsx` —
  `async`, проверка через `await AuthService.ensureSession()`; `__root.tsx` —
  `ensureSession()` вместо `checkSession()` (метод `checkSession` удалён).
- `frontend/src/shared/utils/audio-url-utils.ts` — access для `<audio>` через
  `AuthService.getAccessToken()`; прямое чтение `token:access` из localStorage
  убрано. После refresh в памяти всегда актуальный токен.

Тесты (`npm run test`, 87 тестов / 12 файлов, все зелёные):

- `src/__tests__/auth/services/AuthService.test.ts` — ensureSession (живая
  сессия без запросов; refresh протухшего; очистка при провале; превентивный
  refresh < 2 минут; дедуп параллельных вызовов), isAuthenticated (4 сценария
  expires/exp), getAccessToken, getUserRole. Сеть замокана через
  `vi.mock('axios')` на чистый `authApi` — по договорённости с пользователем
  моки для сетевого кода допустимы.
- `src/__tests__/core/api/AxiosInstance.test.ts` — request-интерцептор
  (заголовок из AuthService, отсутствие при пустой сессии), 401-интерцептор
  (retry после refresh; auth-эндпоинты без refresh; сетевой сбой refresh не
  стирает токены и не делает retry; `_retry` не зацикливает).
- `src/__tests__/routes/…` — по 3 сценария на лоадер `__root` и трёх guard'ов
  банка (redirect на login / redirect не-учителя / проход учителя); AuthService
  замокан. Нюанс: `redirect()` TanStack бросает `Response` с полями `options`
  — ассерты проверяют `options.to`; тип лоадера — объединение, приведение
  `as unknown as () => Promise<unknown>`.
- `src/__tests__/fakeData/auth.ts` (+ barrel) — фабрики: фейковый JWT без
  подписи (читается только payload), `makeFakeAuthResponse`, `seedFakeSession`,
  расчёт exp в прошлом/будущем.

Проверки сборки (все коды выхода 0): eslint (Node 18) по всему `src`,
`npx tsc -b tsconfig.app.json --force` (Node 20), `npm run test` (vitest, Node 20),
`npm run build` (Node 20). По ходу tsc поймал тип лоадера TanStack (см. выше) —
исправлено приведением.

Не входило (по плану §4.5): бэкенд-парсинг токена в JwtAuthenticationFilter и
кросс-табовая гонка ротации refresh.
