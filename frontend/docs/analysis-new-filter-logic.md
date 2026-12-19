# Анализ расхождения логики статуса «Новое»: фильтр vs карточка

## Поток данных

1. Клик по чипу статуса в фильтре: `ReportsAssignmentFilters.tsx:60` → `handleStatusChange` в `useReportsTaskView.ts:53` (страница ученика) или `useTeacherReportsTaskView.ts:76` (страница учителя) → `setStatusFilter` в `useTaskFilters.ts:8`.
2. Формирование payload: `useTaskFilters.ts:39` берёт маппинг `UI_STATUS_TO_BACKEND[NEW]` из `task-status.ts:74` и в `useTaskFilters.ts:56-63` собирает параметры запроса (`status`, `createdAtFrom`, `deadlineExcludeFrom`); даты считаются в `task-status.ts:150-165`.
3. Запрос к API: `useStudentHomeworkData.ts:11` → `StudentDashboardService.ts:14` → `reportsWorkQueryParams.ts:16-17` → GET `/api/student/work` (`StudentWorkController.java:69-81`) → применение фильтров в `StudentWorkService.java:204-219`.
4. Получение данных → маппинг карточки: `useMappedHomework.ts:11` → `ReportsTasksList.tsx:34` → `ReportsAssignmentItem.tsx:12`.
5. Вычисление статуса в карточке: `getReportsAssignmentBadgeType.ts:10` → `mapBackendStatusToUI` в `task-status.ts:111` → бейдж `ReportsStatusBadge` с меткой из `task-status.ts:37`.

## Сравнительная таблица

| Аспект | Фильтры (payload для бэка) | Карточка (отображение статуса) | Расхождение? | Файл и номер строки (начало логики) |
|---|---|---|---|---|
| Файл и строка | маппинг чипа и сборка параметров | функция определения бейджа | — | `task-status.ts:74` и `useTaskFilters.ts:39` / `task-status.ts:111` |
| Условие «Новое» | `status=ASSIGNED` + `createdAt ≥ now−14д` + (`deadline IS NULL` **или** `deadline > now+14д`) | `ASSIGNED` + `deadline=null` → безусловно «Новое» (без проверки даты); иначе `deadline > 14 полных дней` **и** `createdRecently`; отдельно: любой статус, не перечисленный в маппинге (например `CANCELLED`), в конце функции тоже даёт «Новое» | да | `task-status.ts:74-78`, `StudentWorkService.java:204-219` / `task-status.ts:124`, `task-status.ts:128`, `task-status.ts:132` |
| Временной интервал | ровно 14 дней от локальной полуночи (константы `task-status.ts:30` и `task-status.ts:33`), сравнение мгновений на сервере | 14 полных дней, обе даты предварительно округлены до локальной полуночи (`task-status.ts:139-147`, `task-status.ts:168-182`); при `deadline=null` интервал по дедлайну не применяется вовсе | да (для работ без дедлайна ограничение по дате создания у карточки отсутствует) | `task-status.ts:76-77` / `task-status.ts:124` |
| Граничные условия | `createdAt ≥` сегодня 00:00 −14д; `deadline` **строго больше** сегодня 00:00 +14д (`StudentWorkService.java:204-219`) | `days > 14` ⇔ дедлайн ≥ сегодня 00:00 +15д (окно «сегодня+14д … сегодня+15д» карточка считает «Скоро дедлайн», фильтр «Новое» — включает); граница по `createdAt` при округлении до полуночи совпадает с фильтром | да (окно ~1 суток по дедлайну) | `StudentWorkService.java:204` / `task-status.ts:126-128` |
| Формат дат | ISO-8601 UTC (`task-status.ts:155`, `task-status.ts:164`), сервер разбирает как `Instant` (`StudentWorkController.java:76-77`) | ISO-8601 строка из DTO (`studentWorkCard.ts:11`), перед сравнением приводится к локальной полуночи (`task-status.ts:143-146`, `task-status.ts:175-179`) | формат — нет; гранулярность сравнения (мгновение против суток) — да | `task-status.ts:150-165` / `task-status.ts:139-147` |
| Источник констант | `URGENT_DEADLINE_DAYS` и `CREATED_RECENTLY_DAYS` (`task-status.ts:30`, `task-status.ts:33`) через `UI_STATUS_TO_BACKEND` | те же константы, но условие переписано отдельной реализацией внутри `mapBackendStatusToUI`; третья независимая копия правила «14 дней» — `useStudentDashboardData.ts:24-29` и `useStudentDashboardData.ts:51-59`; дубль функции «даты N дней назад» — `datePresets.ts:47-55` | да | `task-status.ts:30,33` / `task-status.ts:126-128`, `useStudentDashboardData.ts:48` |

## Общая функция или дублирование

Общей функции, вычисляющей «Новое» для обоих случаев, **нет**. Предикат описан дважды независимо в одном файле:

- копия №1 (фильтр) — маппинг `UI_STATUS_TO_BACKEND`, `task-status.ts:74-78`;
- копия №2 (карточка) — `mapBackendStatusToUI`, `task-status.ts:111-133` (ветки `task-status.ts:124`, `task-status.ts:126-128`, fallback `task-status.ts:132`);
- копия №3 (блок «Новые задания» дашборда ученика) — `useStudentDashboardData.ts:48-59`, формирует тот же payload, что и фильтр, но копией кода.

Общими являются только константы `URGENT_DEADLINE_DAYS` / `CREATED_RECENTLY_DAYS` (`task-status.ts:30`, `task-status.ts:33`); сама логика сравнения дублируется.

## Расхождения, объясняющие баг (в карточке «Новое», в фильтре «Нового» нет)

1. **Работы без дедлайна, созданные 14 и более дней назад.** Карточка безусловно выставляет «Новое» при отсутствии дедлайна (`task-status.ts:124`), не проверяя `createdAt`; фильтр всегда передаёт `createdAtFrom` (`task-status.ts:77`), и бэкенд отсекает такие работы (`StudentWorkService.java:214-219`). Условие `deadline IS NULL` в фильтре при этом проходит (`StudentWorkService.java:204-211`) — упирается именно в порог по дате создания.
2. **Статусы, не перечисленные в маппинге (например `CANCELLED`).** Fallback `mapBackendStatusToUI` возвращает «Новое» для любого неперечисленного статуса (`task-status.ts:132`), тогда как фильтр жёстко отправляет `status=ASSIGNED` (`task-status.ts:75`) — такие карточки в выдачу фильтра не попадают.
3. **Обратное направление (лишние элементы в фильтре).** Работы с дедлайном в интервале «сегодня+14д … сегодня+15д» фильтр считает «Новыми» (`task-status.ts:76` + строгое сравнение в `StudentWorkService.java:207-211`), а карточка помечает их как «Скоро дедлайн» (`task-status.ts:127`).

Названия меток: чип фильтра — «Новое» (`task-status.ts:49`), бейдж карточки — «Новое» (`task-status.ts:37`), заголовок блока дашборда — «Новые задания» (`StudentAssignmentList.tsx:39`).
