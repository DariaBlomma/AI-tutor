# План реализации: Страница отчётов (единая для студента и учителя)

## Краткое описание

Разработать единую страницу Отчётов (`/reports`), переиспользуемую для обеих ролей. Студент видит свои назначения, учитель — назначения выбранного ученика через дропдаун в шапке.

**Ключевые решения:**
- Общие компоненты (карточки, фильтры-чипы, прогресс-бар) живут в модуле `reports`.
- Student и Teacher модули импортируют общие компоненты из `reports`.
- Статус выполнения переименовывается в `TaskAssignmentStatus` и переносится в модуль `task` (общий для всех).
- Добавляются новые статусы: PENDING_REVIEW, NEEDS_REVISION.
- DTO в модуле `reports` имеют префикс `Reports` для избежания коллизий. DTO ученика (`StudentBrief`) остаётся в модуле `student`.

---

## Шаг 1: Переименовать и перенести статус выполнения

- Переименовать тип `WorkStatus` в `TaskAssignmentStatus`.
- Переместить его в модуль `task` (например, `src/task/types/models/index.ts`).
- Добавить новые значения: `PENDING_REVIEW`, `NEEDS_REVISION`. (на фронте и бэке)
- Обновить все импорты в проекте (ИИ-агент должен сам найти через поиск и обновить все файлы, где использовался `WorkStatus`).
- Удалить старый файл после миграции.

---

## Шаг 2: Расширить UITaskStatus и маппинг

- Добавить в enum `UITaskStatus`: `PENDING_REVIEW`, `NEEDS_REVISION`.
- Обновить функцию маппинга backend (`TaskAssignmentStatus`) → UI (`UITaskStatus`).
- Обновить типы фильтров-чипов для поддержки новых статусов.

---

## Шаг 3: Перенести общие UI компоненты в reports

Перенести в `src/reports/ui/widgets/`:
- Компонент карточки назначения (с прогресс-баром, статусом, дедлайном).
- Компонент фильтров-чипов (адаптировать под новые статусы).
- Компонент прогресс-бара.
- Вспомогательные утилиты форматирования дат и статусов.

Student и Teacher модули будут импортировать эти компоненты из `reports`. Дублирование кода недопустимо.

---

## Шаг 4: Создать DTO для API

**Фронтенд DTO:**
- `src/student/types/models/student-brief.ts`:
  - `StudentBrief` — DTO для дропдауна выбора ученика (принадлежит модулю студента).
- `src/reports/types/models/reports-assignment.ts`:
  - `ReportsAssignmentResponse` — карточка назначения (id, taskId, taskName, status: TaskAssignmentStatus, deadline, progress, dates).
  - `ReportsAssignmentPage` — пагинированный ответ.

**Бэкенд DTO:**
- `StudentBriefDto` (id, userName, firstName, lastName, email).
- `ReportsAssignmentResponseDto` (поля как у фронтенд DTO).
- `ReportsAssignmentPageDto` (content, totalElements, totalPages, number, size).

---

## Шаг 5: Бэкенд — Добавить новые статусы в enum

- Файл: `com.aitutor.backend.enums.TaskAssignmentStatus` (переименовать из WorkStatus, если он был в бэкенде, или создать/обновить).
- Добавить значения: `PENDING_REVIEW`, `NEEDS_REVISION`.

---

## Шаг 6: Бэкенд — Создать TeacherReportsController

**Endpoint: `GET /api/teacher/students`**
- Возвращает список учеников учителя для дропдауна.
- Response: `List<StudentBriefDto>`.

**Endpoint: `GET /api/teacher/reports/{studentId}/works`**
- Query params: `status` (TaskAssignmentStatus), `page`, `size`, `sortBy`, `sortDirection`, `deadlineFrom`, `deadlineTo`, `completedAtFrom`, `completedAtTo`.
- Возвращает пагинированный список назначений ученика.
- Response: `ReportsAssignmentPageDto`.
- Логика фильтрации по датам:
  - Статус COMPLETED → фильтр по `completedAt`.
  - Статус EXPIRED → фильтр по `deadline`.
  - Остальные → дата не применяется.

---

## Шаг 7: Бэкенд — Создать TeacherReportsService

- Метод `getMyStudents(teacherId)` — запрос к БД.
- Метод `getStudentWorks(studentId, filters)` — запрос к БД с фильтрацией и пагинацией.
- Логика расчёта прогресса (completedItems/totalItems) для уроков.

---

## Шаг 8: Фронтенд — Создать хуки для Teacher

**`useTeacherStudents()`**
- Запрос: `GET /api/teacher/students`.
- Возвращает список учеников для дропдауна.
- Кэширование: 5 минут.

**`useTeacherStudentWorks(studentId, filters)`**
- Запрос: `GET /api/teacher/reports/{studentId}/works`.
- Возвращает пагинированный список назначений.
- Зависимость от studentId и filters.
- Авто-рефетч при изменении фильтров.

---

## Шаг 9: Фронтенд — Создать TeacherStudentSelect

- Дропдаун с поиском (react-select или аналог).
- Поиск по имени, фамилии, email.
- Вызов хука `useTeacherStudents()`.
- Стили: модульные SCSS.

---

## Шаг 10: Фронтенд — Адаптировать TeacherReportsFilters

- Использовать общие фильтры-чипы из `reports/ui/widgets/`.
- Добавить чипы: "На проверке" (PENDING_REVIEW), "На доработке" (NEEDS_REVISION).
- Логика фильтрации по датам (как у студента).

---

## Шаг 11: Фронтенд — Переделать TeacherReportsView

**Структура:**
1. Заголовок "Отчёты".
2. TeacherStudentSelect (дропдаун выбора ученика).
3. Если ученик выбран:
   - TeacherReportsFilters (фильтры по статусу и дате).
   - Список карточек назначений (общий компонент из reports).
   - Pagination.
4. Если ученик не выбран: placeholder "Выберите ученика для просмотра отчётов".

**Клик по карточке:** переход на `/teacher/students/{studentId}/work/{workId}/report` (ReportDetailView).

---

## Шаг 12: Фронтенд — Обновить StudentHomeworkView

- Заменить локальные компоненты на импорты из `reports/ui/widgets/`.
- Удалить дублирующиеся компоненты из student модуля.
- `TaskAssignmentStatus` импортировать из `task/types/models/`.

---

## Шаг 13: Верификация

**Автоматические проверки:**
```bash
npx tsc --noEmit
npm run lint