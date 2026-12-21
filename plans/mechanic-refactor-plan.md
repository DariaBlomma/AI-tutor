# План: перенос поля `mechanic` из TaskItem в Task (front-часть)

Контекст: на бэке поле `mechanic` перенесено из `TaskItem` в `Task`. В `ExamMechanic` поле `mechanic` тоже есть (тип `TaskMechanic`). Бэк полностью поправлен, фронт — частично. Задача: найти ВСЕ места на фронте, связанные с этими данными, а затем отрефакторить послойно.

Эталон — текущий код бэка (`../backend`). Enum: `TaskMechanic` = `WORD_FORMATION | GAP_FILL | TFNS | MATCHING`.

> **⚠️ УТОЧНЕНИЕ (решения пользователя, 18.12.2026):**
> 1. На бэке миграция тоже проведена не до конца. Целевой контракт — **`mechanic` (единичное значение `TaskMechanic`) везде**: имя поля `mechanic`, без списков `List<String>`, без варианта `mechanics`. Хвосты бэка см. в разделе ШАГ 2Б; проверка фронта в ШАГе 3 — относительно целевого контракта, а не текущего кода бэка.
> 2. **В1 — решено:** поле `mechanic` добавить на бэк в `WorkReportDetailDto` (Б4 ниже); на фронте тип оставить как есть.
> 3. **В2 — решено:** на фронте переименовать в `mechanic` ВСЁ, включая внутренние имена (state формы, пропсы компонентов) — ШАГ 4.7 тоже входит в объём рефакторинга.

---

## ШАГ 1. Полный список DTO бэка ✅

### 1.1. Основные DTO (папка `dto/task`)

| DTO | Файл | Поле mechanic | Прочие ключевые поля |
|---|---|---|---|
| `TaskCreateRequest` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskCreateRequest.java` | `mechanic: TaskMechanic` (строка 45) | `name, instruction, context, items: List<TaskItemRequest>, levels, examType, examMechanicId, isPrimary, parentTaskId, topicIds, taskTypeIds, courseIds` |
| `TaskUpdateRequest` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskUpdateRequest.java` | `mechanic: TaskMechanic` (строка 47) | те же, что у Create |
| `TaskResponse` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskResponse.java` | `mechanic: TaskMechanic` (строка 30) | `id, publicId, name, previewText, instruction, context, isMixed, levels, examType, topics, taskTypes, items: List<TaskItemResponse>, createdAt, courseIds, isPrimary, parentTaskId, examMechanicId, examTaskNumber` |
| `TaskSummaryResponse` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskSummaryResponse.java` | `mechanic: TaskMechanic` (строка 31) | `id, publicId, name, previewText, isMixed, levels, examType, topics, taskTypes, itemCount, createdAt, createdById, courseIds, isPrimary, parentTaskId, examMechanicId, examTaskNumber` |
| `TaskItemRequest` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskItemRequest.java` | **НЕТ mechanic** | `prompt, correctAnswer, data` |
| `TaskItemResponse` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskItemResponse.java` | **НЕТ mechanic** | `id, prompt, correctAnswer, data, position` |
| `TaskAssignmentDto` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskAssignmentDto.java` | — | record: `studentId, studentName, lastName` |
| `TaskUsageResponse` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskUsageResponse.java` | — | `hasActiveAssignments, hasSubmissions` |
| `TaskCourseIdsRequest` | `../backend/src/main/java/com/aitutor/backend/dto/task/TaskCourseIdsRequest.java` | — | `courseIds: Set<Long>` |

### 1.2. DTO папки `dto/exammechanic`

| DTO | Файл | Поле mechanic |
|---|---|---|
| `ExamMechanicRequest` | `../backend/src/main/java/com/aitutor/backend/dto/exammechanic/ExamMechanicRequest.java` | `mechanic: TaskMechanic` (строка 45) |
| `ExamMechanicResponse` | `../backend/src/main/java/com/aitutor/backend/dto/exammechanic/ExamMechanicResponse.java` | `mechanic: TaskMechanic` (строка 26) |
| `ExamMechanicSummaryResponse` | `../backend/src/main/java/com/aitutor/backend/dto/exammechanic/ExamMechanicSummaryResponse.java` | `mechanic: TaskMechanic` (строка 21) |
| `ExamMechanicDropdownItem` | `../backend/src/main/java/com/aitutor/backend/dto/exammechanic/ExamMechanicDropdownItem.java` | `mechanic: TaskMechanic` (строка 26) |

### 1.3. Производные DTO, где встречается `mechanic` (заполняется бэком из Task/ExamMechanic)

| DTO | Файл | Поле mechanic | Комментарий в коде |
|---|---|---|---|
| `StudentWorkResponse` | `backend/.../dto/student/StudentWorkResponse.java` | `mechanic: List<String>` | «Уникальные механики … (чипы)» |
| `StudentWorkDetailResponse` | `backend/.../dto/student/StudentWorkDetailResponse.java` | `mechanic: List<String>` | «Уникальные механики … (чипы)» |
| `TaskReportRow` | `backend/.../dto/report/TaskReportRow.java` | `mechanic: String` | «Механика задания» |
| `ExamTaskReportRow` | `backend/.../dto/report/ExamTaskReportRow.java` | `mechanic: String` | «Механика задания (exam_mechanics.base_item_type)» |
| `WorkItemAnswerDto` | `backend/.../dto/report/WorkItemAnswerDto.java` | `mechanic: String` | «Формат пункта … определяет, что лежит в content» |

### 1.4. DTO, вкладывающие Task-DTO (по цепочке тоже зависят от mechanic)

| DTO | Файл | Что вложено |
|---|---|---|
| `CourseResponse.OrderedTask` | `backend/.../dto/course/CourseResponse.java` | `task: TaskSummaryResponse` |

### 1.5. Сущности (эталон)

- `Task.mechanic: TaskMechanic` — `entities/Task.java:73-74`, колонка `tasks.mechanic`, NOT NULL
- `TaskItem` — `entities/TaskItem.java` — поля mechanic **нет**
- `ExamMechanic.mechanic: TaskMechanic` — `entities/ExamMechanic.java:71-72`, колонка `exam_mechanics.mechanic`
- Enum `TaskMechanic` — `backend/.../enums/TaskMechanic.java`: `WORD_FORMATION, GAP_FILL, TFNS, MATCHING`

---

## ШАГ 2. Эндпоинты бэка, использующие эти DTO ✅

Контекст-путь сервлета: `/api` (`backend/src/main/resources/application.yaml:41-42`).

### 2.1. `TaskController` — `@RequestMapping("/tasks")` (`backend/.../controllers/TaskController.java`)

| HTTP + путь | Метод | Возврат / приём | Файл:строка |
|---|---|---|---|
| `GET /api/tasks` (фильтры: taskTypeId, includeMixed, search, **mechanics** ← фильтр по TaskMechanic, levels, examType, courseIds, page, size) | `getAll` | `Page<TaskSummaryResponse>` | TaskController.java:33-34 |
| `GET /api/tasks/{id}` | `getById` | `TaskResponse` | TaskController.java:57-58 |
| `GET /api/tasks/by-public-id/{publicId}` | `getByPublicId` | `TaskResponse` | TaskController.java:63-64 |
| `GET /api/tasks/by-public-id/{publicId}/usage` | `getUsageByPublicId` | `TaskUsageResponse` | TaskController.java:72-73 |
| `POST /api/tasks` | `create` | приём `TaskCreateRequest` → `TaskResponse` | TaskController.java:77-79 |
| `PUT /api/tasks/{id}` | `update` | приём `TaskUpdateRequest` → `TaskResponse` | TaskController.java:84-85 |
| `DELETE /api/tasks/{id}` | `delete` | void | TaskController.java:91 |
| `PUT /api/tasks/{id}/courses` | `updateTaskCourseIds` | приём `TaskCourseIdsRequest` → `TaskResponse` | TaskController.java:102-103 |
| `GET /api/tasks/{id}/assignments` | `getAssignments` | `List<TaskAssignmentDto>` | TaskController.java:113-114 |

⚠️ Имя query-параметра фильтра — **`mechanics`** (не `mechanic`), см. TaskController.java:40.

### 2.2. `ExamMechanicController` — `@RequestMapping("/admin/exam-mechanics")` (`backend/.../controllers/ExamMechanicController.java`)

| HTTP + путь | Метод | Возврат / приём | Файл:строка |
|---|---|---|---|
| `GET /api/admin/exam-mechanics` (examType, examYear, status) | `list` | `List<ExamMechanicSummaryResponse>` | ExamMechanicController.java:36-37 |
| `GET /api/admin/exam-mechanics/{id}` | `getById` | `ExamMechanicResponse` | ExamMechanicController.java:44-45 |
| `POST /api/admin/exam-mechanics` | `create` | приём `ExamMechanicRequest` → `ExamMechanicResponse` | ExamMechanicController.java:49-50 |
| `PATCH /api/admin/exam-mechanics/{id}/archive` | `archive` | `ExamMechanicResponse` | ExamMechanicController.java:54-55 |
| `DELETE /api/admin/exam-mechanics/{id}` | `delete` | void | ExamMechanicController.java:59-60 |

### 2.3. `ExamMechanicActiveController` — `@RequestMapping("/tasks/exam-mechanics")` (`backend/.../controllers/ExamMechanicActiveController.java`)

| HTTP + путь | Метод | Возврат | Файл:строка |
|---|---|---|---|
| `GET /api/tasks/exam-mechanics/active?examType=&year=` | `active` | `List<ExamMechanicDropdownItem>` | ExamMechanicActiveController.java:26-27 |

### 2.4. `StudentWorkController` (без class-level RequestMapping) (`backend/.../controllers/StudentWorkController.java`)

| HTTP + путь | Метод | Возврат / приём | Файл:строка |
|---|---|---|---|
| `POST /api/teacher/assignments` | `assign` | приём `AssignTasksRequest` → `AssignmentResultResponse` | StudentWorkController.java:45-47 |
| `PATCH /api/teacher/assignments/{workId}/cancel` | `cancel` | `StudentWorkResponse` (mechanic) | StudentWorkController.java:53-54 |
| `GET /api/student/work` | `getMyWork` | `Page<StudentWorkResponse>` (mechanic) | StudentWorkController.java:67-68 |
| `POST /api/student/work/{workId}/start` | `startWork` | `StudentWorkDetailResponse` (mechanic) | StudentWorkController.java:95-96 |
| `GET /api/student/work/{workId}` | `getWorkDetail` | `StudentWorkDetailResponse` (mechanic) | StudentWorkController.java:102-103 |
| `GET /api/student/work/{workId}/summary` | `getSummary` | `StudentWorkSummaryResponse` | StudentWorkController.java:140-141 |
| `GET /api/student/work/{workId}/report` | `getWorkReport` | `WorkReportDetailDto` (внутри `WorkItemAnswerDto.mechanic`) | StudentWorkController.java:147-148 |
| `POST /api/student/work/{workId}/items/{itemId}/submit` | `submitItem` | `StudentSubmitAnswerResponse` | StudentWorkController.java:112-113 |
| `POST /api/student/work/{workId}/matching/submit` | `submitMatching` | `StudentSubmitMatchingResponse` | StudentWorkController.java:125-126 |
| `POST /api/student/work/{workId}/complete` | `completeWork` | `StudentWorkCompleteResponse` | StudentWorkController.java:133-134 |

### 2.5. `TeacherReportController` — `@RequestMapping("/teacher")` (`backend/.../controllers/TeacherReportController.java`)

| HTTP + путь | Метод | Возврат | Файл:строка |
|---|---|---|---|
| `GET /api/teacher/reports/{studentId}/works` | `getStudentWorks` | `Page<StudentWorkResponse>` (mechanic) | TeacherReportController.java:37-38 |
| `GET /api/teacher/reports/{studentId}/completed` | `getCompletedReports` | `CompletedReportsResponse` (внутри `TaskReportRow.mechanic`) | TeacherReportController.java:61-62 |
| `GET /api/teacher/reports/{studentId}/completed/exam` | `getExamCompletedReports` | `CompletedExamReportsResponse` (внутри `ExamTaskReportRow.mechanic`) | TeacherReportController.java:76-77 |
| `GET /api/teacher/students/{studentId}/work/{workId}/report` | `getWorkDetails` | `WorkReportDetailDto` (внутри `WorkItemAnswerDto.mechanic`) | TeacherReportController.java:87-88 |

### 2.6. `StudentReportController` — `@RequestMapping("/student")` (`backend/.../controllers/StudentReportController.java`)

| HTTP + путь | Метод | Возврат | Файл:строка |
|---|---|---|---|
| `GET /api/student/reports/completed` | `getCompletedReports` | `CompletedReportsResponse` (→ `TaskReportRow.mechanic`) | StudentReportController.java:32-33 |
| `GET /api/student/reports/completed/exam` | `getExamCompletedReports` | `CompletedExamReportsResponse` (→ `ExamTaskReportRow.mechanic`) | StudentReportController.java:44-45 |

### 2.7. `CourseController` — `@RequestMapping("/courses")` (`backend/.../controllers/CourseController.java`)

| HTTP + путь | Метод | Возврат | Файл:строка |
|---|---|---|---|
| `GET /api/courses` | `getAll` | `List<CourseSummaryResponse>` | CourseController.java:32-33 |
| `GET /api/courses?taskId={taskId}` | `getAllWithTaskFlag` | `List<CourseByTaskResponse>` | CourseController.java:41-42 |
| `GET /api/courses/{id}` | `getById` | `CourseResponse` (внутри `OrderedTask.task: TaskSummaryResponse` ← mechanic) | CourseController.java:48-49 |
| `POST /api/courses` | `create` | `CourseResponse` | CourseController.java:54-56 |
| `PUT /api/courses/{id}` | `update` | `CourseResponse` | CourseController.java:62-63 |
| `DELETE /api/courses/{id}` | `delete` | void | CourseController.java:70-72 |
| `POST /api/courses/{id}/tasks` | `addTask` | `CourseResponse` | CourseController.java:78-79 |
| `DELETE /api/courses/{id}/tasks/{taskId}` | `removeTask` | `CourseResponse` | CourseController.java:86-87 |
| `PUT /api/courses/{id}/tasks/order` | `reorder` | `CourseResponse` | CourseController.java:97-98 |
| `POST /api/courses/bulk-add` | `bulkAddTasks` | void | CourseController.java:108-109 |

---

## ШАГ 2Б. Хвосты на бэке — надо исправить (по решению: везде `mechanic`) ⚠️

### Контрактные хвосты (влияют на API)

| # | Что сейчас | Где | Что должно стать |
|---|---|---|---|
| Б1 | Query-параметр `GET /api/tasks` называется **`mechanics`** (`@RequestParam TaskMechanic mechanics`) | `TaskController.java:40` (и прокидка в `taskService.getAllPaged` на :53) | параметр `mechanic` (фронт уже шлёт `mechanic`) |
| Б2 | `StudentWorkResponse.mechanic: List<String>` («Уникальные механики пунктов») — рудимент пер-пунктовых механик; бэк кладёт одноэлементный список (`List.of(task.getMechanic().name())`) | `dto/student/StudentWorkResponse.java:43`; заполнение: `services/student/StudentWorkService.java:353` | `mechanic: TaskMechanic` (единичное значение, nullable) |
| Б3 | `StudentWorkDetailResponse.mechanic: List<String>` — то же | `dto/student/StudentWorkDetailResponse.java:44`; заполнение: `services/student/StudentExecutionService.java:581` | `mechanic: TaskMechanic` |
| Б4 | `WorkReportDetailDto` **не содержит** поле `mechanic`, а фронт его ждёт (`ReportSummary.tsx` считает пункты MATCHING) — решено: добавить на бэк | `dto/report/WorkReportDetailDto.java`; сборка: `services/student/StudentExecutionService.java:408` и `services/report/TeacherReportService.java:134` | добавить `mechanic: TaskMechanic` + заполнить из `task.mechanic` в обоих builder-ах (фронт не меняется) |

### Устаревшие комментарии (править в том же проходе)

- `dto/student/StudentWorkResponse.java:42-43` — «Уникальные механики пунктов (чипы)»
- `dto/student/StudentWorkDetailResponse.java:44` — «Уникальные механики пунктов (чипы)»
- `dto/report/TaskReportRow.java:19` — «первый itemType пункта задания»
- `dto/report/ExamTaskReportRow.java:19` — «exam_mechanics.base_item_type» (колонка теперь `mechanic`)
- `dto/report/WorkItemAnswerDto.java:23` — «Формат пункта … определяет, что лежит в content» (значение берётся из `task.mechanic`, см. `StudentExecutionService.java:622`)

### Косметика (не контракт; можно тем же проходом)

- Локальные переменные `mechanics` в сервисах: `TaskSpecifications.java:60-65`, `TaskContentValidator.java:26-226`, `TaskItemAnswers.java:26-58`, `StudentExecutionService.java:170,461`, `TeacherReportService.java:163-166`, `TaskPreviewBuilder.java:39`, `ExamMechanicService.java:126-129`, `ExamMechanicMapper.java:66-71`

---

## ШАГ 3. Вызовы эндпоинтов на фронте + проверка контрактов ✅

Легенда контракта (целевой): поле называется **`mechanic`**, тип — единичное значение `TaskMechanic`. Проверка: ✅ = совпадает с целевым контрактом; ❌ = не совпадает, указано что чинить.

### 3.1. Модуль task (банк заданий)

| Эндпоинт | Вызов на фронте (файл:строка, функция) | Куда сохраняется | Тип фронта | Контракт |
|---|---|---|---|---|
| `GET /api/tasks` | `TasksBankService.getTasks` — `task/services/TasksBankService.ts:22-30`; вызывается из `task/ui/views/TasksBankView/TasksBankView.tsx:149` (fetcher → `useTasksBank`, состояние `pageData`) | `useTasksBank` → `pageData` (`task/hooks/useTasksBank.ts:20-71`) → `pageItems` | `PageDto<TaskSummary>` | Тип: ✅ `TaskSummary.mechanic: TaskMechanic` (`task/types/models/index.ts:164`). **Параметр фильтра: ❌ имя** — фронт шлёт `mechanic` (`TasksQueryParams.mechanic`, models/index.ts:57; `TasksBankView.tsx:152`), бэк ждёт `mechanics` (Б1). Чинится на бэке; фронт остаётся как есть |
| `POST /api/tasks` | `TasksBankService.createTask` — TasksBankService.ts:33-36; вызов: `task/hooks/useCreateTask.ts:81` | результат игнорируется (успех → навигация) | `TaskResponseDto` (ответ) | ✅ `TaskCreateRequestDto.mechanic` (models/index.ts:233); payload собирает `buildTaskPayload` — `mechanic: form.mechanics` (`task/utils/buildTaskPayload.ts:120`) |
| `PUT /api/tasks/{id}` | `TasksBankService.updateTask` — TasksBankService.ts:39-42; вызов: `useCreateTask.ts:117` (`useUpdateTask`) | — | `TaskUpdateRequestDto` | ✅ `mechanic` (models/index.ts:259), тот же `buildTaskPayload` |
| `DELETE /api/tasks/{id}` | `TasksBankService.deleteTask` — TasksBankService.ts:45-47; вызов: `TasksBankView.tsx:228` | — | — | mechanic нет |
| `PUT /api/tasks/{id}/courses` | `TasksBankService.updateTaskCourseIds` — TasksBankService.ts:54-56; вызов: `task/hooks/useTaskDetailCourses.ts:37` | — | — | mechanic нет |
| `GET /api/tasks/by-public-id/{publicId}` | `TasksBankService.getTaskByPublicId` — TasksBankService.ts:59-62; вызов: `task/hooks/useTaskDetail.ts:23` | react-query `['task', publicId]` → `data` | `TaskResponseDto` | ✅ `TaskResponseDto.mechanic` (models/index.ts:321); `TaskItemResponseDto` без mechanic ✅ (models/index.ts:328-335) |
| `GET /api/tasks/by-public-id/{publicId}/usage` | `TasksBankService.getTaskUsage` — TasksBankService.ts:68-71; вызов: `task/hooks/useTaskUsage.ts:22` | состояние `usage` | `TaskUsageDto` | mechanic нет |
| `GET /api/tasks/{id}/assignments` | `TasksBankService.getTaskAssignments` — TasksBankService.ts:77-80; вызовы: `task/hooks/useTaskAssignments.ts:20` и дубль `student/hooks/useTaskAssignments.ts:18` | состояние `assignments` | `TaskAssignmentDto` | mechanic нет |

### 3.2. Экзамен-механики

| Эндпоинт | Вызов на фронте | Куда сохраняется | Тип фронта | Контракт |
|---|---|---|---|---|
| `GET /api/tasks/exam-mechanics/active` | `ExamMechanicsService.getActive` — `task/services/ExamMechanicsService.ts:13-18`; вызов: `task/hooks/useExamMechanics.ts:32` | useState `mechanics: ExamMechanicDropdownItem[]` (useExamMechanics.ts:18) | `ExamMechanicDropdownItem` | ✅ поле `mechanic: TaskMechanic` (`task/types/models/index.ts:135`) |
| `GET/POST/PATCH/DELETE /api/admin/exam-mechanics...` | **вызовов на фронте нет** (сервис не заведён) | — | — | вне фронта; при появлении админки — зеркалировать `ExamMechanicRequest/Response` |

### 3.3. Модуль student (выполнение работ, дашборд)

| Эндпоинт | Вызов на фронте | Куда сохраняется | Тип фронта | Контракт |
|---|---|---|---|---|
| `GET /api/student/work` | `StudentDashboardService.getWorks` — `student/services/StudentDashboardService.ts:15-20`; вызовы: `student/hooks/useStudentHomeworkData.ts:12` (стр. «ДЗ», через `reports/hooks/useReportsWorksPage.ts`) и `student/hooks/useStudentDashboardData.ts:36,51` (дашборд) | react-query → `works` → маппинг `mapToStudentWorkCard` (`student/utils/dashboardUtils.ts:5-23`) ← `useMappedHomework.ts:10`, `useStudentDashboard.ts` | `ReportsAssignmentPage` → `ReportsAssignmentResponse` → `StudentWorkCard` | ❌ двойное: (1) `dashboardUtils.ts:18` читает `work.mechanics`, а в `ReportsAssignmentResponse` поле `mechanic` — **ошибка компиляции TS**; (2) `StudentWorkCard.mechanics` (`student/types/models/studentWorkCard.ts:20`) — имя поля `mechanics` вместо целевого `mechanic` |
| `GET /api/student/work/{workId}` | `StudentWorkService.getWorkDetail` — `student/services/StudentWorkService.ts:24-27`; вызов: `student/hooks/useWorkExecution.ts:64` | react-query `['student','work',workId]` → `workDetail` | `StudentWorkDetailResponse` | ❌ `work.ts:56` — поле `mechanics?: WorkMechanics \| null`; целевое имя `mechanic` (после Б3 бэк шлёт единичный `mechanic`) |
| `POST /api/student/work/{workId}/start` | `StudentWorkService.startWork` — StudentWorkService.ts:30-33; вызов: useWorkExecution.ts:153 | мутация, результат → invalidate | `StudentWorkDetailResponse` | тот же ❌ |
| `POST .../items/{itemId}/submit` | `StudentWorkService.submitAnswer` — StudentWorkService.ts:36-46; вызов: useWorkExecution.ts:166 | мутация | `StudentSubmitAnswerResponse` | mechanic нет |
| `POST .../matching/submit` | `StudentWorkService.submitMatching` — StudentWorkService.ts:49-58; вызов: useWorkExecution.ts:201 | мутация | `StudentSubmitMatchingResponse` | mechanic нет |
| `POST .../complete` | `StudentWorkService.completeWork` — StudentWorkService.ts:61-64; вызов: useWorkExecution.ts:246 | мутация | заявлен `StudentWorkDetailResponse` | ⚠️ вне темы mechanic: бэк возвращает `StudentWorkCompleteResponse`, а не Detail — расхождение типов, починить отдельно |
| `GET .../summary` | `StudentWorkService.getWorkSummary` — StudentWorkService.ts:67-70 | **вызовов нет — метод не используется** | `StudentWorkSummaryResponse` | mechanic нет |

### 3.4. Модуль reports (отчёты ученика и учителя)

| Эндпоинт | Вызов на фронте | Куда сохраняется | Тип фронта | Контракт |
|---|---|---|---|---|
| `GET /api/student/work/{workId}/report` | `ReportsStudentService.getWorkReportDetail` — `reports/services/ReportsStudentService.ts:14-19`; вызов: `routes/student/work.$workId.report.tsx:23` | `useReportDetail` (`reports/hooks/useReportDetail.ts`) → react-query | `WorkReportDetailDto` | ❌ два: (1) фронт декларирует `mechanic` (`reports/types/models/index.ts:21`), но **бэк поле не отдаёт** (см. вопрос В1); (2) `WorkItemAnswerDto.itemType` (index.ts:39) vs бэк `mechanic` — переименовать на фронте |
| `GET /api/teacher/students/{studentId}/work/{workId}/report` | `ReportsTeacherService.getWorkReportDetail` — `reports/services/ReportsTeacherService.ts:17-25`; вызов: `routes/teacher/students/$studentId/work/$workId.report.tsx:22` | тот же `useReportDetail` | `WorkReportDetailDto` | те же ❌ |
| `GET /api/teacher/reports/{studentId}/works` | `ReportsTeacherService.getStudentWorks` — ReportsTeacherService.ts:28-37; вызов: `teacher/hooks/useTeacherStudentWorks.ts:28` | `useReportsWorksPage` → `works` → `mapToStudentWorkCard` | `ReportsAssignmentPage` | тот же ❌, что `GET /api/student/work` (dashboardUtils) |
| `GET /api/teacher/reports/{studentId}/completed` и `GET /api/student/reports/completed` | `ReportsTeacherService.getCompletedReports` (:40-49) / `ReportsStudentService.getCompletedReports` (:22-28); вызовы: `reports/hooks/useCompletedReports.ts:37-38` | react-query → `months: MonthReport[]` | `TaskReportRow` | ✅ `TaskReportRow.mechanic: TaskMechanic` (`reports/types/models/reports-completed.ts:23`) |
| `GET /api/teacher/reports/{studentId}/completed/exam` и `GET /api/student/reports/completed/exam` | `ReportsTeacherService.getExamCompletedReports` (:52-61) / `ReportsStudentService.getExamCompletedReports` (:31-39); вызовы: `reports/hooks/useExamCompletedReports.ts:42-43` | react-query → `months: ExamMonthReport[]` | `ExamTaskReportRow` | ✅ `mechanic: TaskMechanic` (`reports-exam.ts:29`) |

### 3.5. Курсы и назначения (mechanic не затрагивают, для полноты)

- `GET /api/courses` → `CoursesService.getCourses` (teacher/services/CoursesService.ts:17-20) ← `teacher/hooks/useTeacherCourses.ts:32` — `CourseSummary[]`
- `POST /api/courses` → `createCourse` (:23-27) ← useTeacherCourses.ts:58
- `GET /api/courses?taskId=` → `getCoursesWithTaskFlag` (:30-33) ← `teacher/hooks/useTaskCourses.ts:31` — `CourseByTask[]`
- `POST /api/courses/{id}/tasks`, `DELETE /api/courses/{id}/tasks/{taskId}` ← useTaskCourses.ts:54-55; `POST /api/courses/bulk-add` ← `task/ui/widgets/TaskCoursePopup/TaskCoursePopup.tsx:51`
- `GET /api/courses/{id}` (CourseResponse с вложенным `TaskSummaryResponse.mechanic`) — **фронт не вызывает**; при вызове использовать TaskSummary
- `POST /api/teacher/assignments` → `TeacherStudentsService.assignTasks` (teacher/services/TeacherStudentsService.ts:18-21) ← `teacher/hooks/useAssignTaskToStudents.ts:72`
- `PATCH /api/teacher/assignments/{workId}/cancel` — **фронт не вызывает**

---

## ШАГ 4. Остальные использования типов на фронте ✅

Проверка типов: `tsc -b tsconfig.app.json` (честная сборка) даёт ровно **2 ошибки** (обе — «хаос» частичного рефакторинга):
1. `src/reports/ui/widgets/ReportSummary/ReportSummary.tsx:31` — `report.mechanics` не существует в `WorkReportDetailDto` (там `mechanic`)
2. `src/student/utils/dashboardUtils.ts:18` — `work.mechanics` не существует в `ReportsAssignmentResponse` (там `mechanic`)

⚠️ Скрипт `npm run type-check` (`tsc --noEmit` по корневому solution-tsconfig с `"files": []`) ничего не проверяет — починить скрипт (`tsc -b`).

### 4.1. Тип `TaskSummary` / `TaskResponseDto` — поле `mechanic` (имя корректное)

- `task/hooks/useTaskDetail.ts:23` — данные → TaskResponseDto
- `task/utils/taskFormHydration.ts:58` — `const mechanics = task.mechanic ?? 'WORD_FORMATION'` (гидрация формы редактирования)
- `task/ui/views/TaskDetailView/TaskDetailView.tsx:87` — `mechanics={task.mechanic}` → TaskPreviewChips
- `task/ui/views/TaskDetailView/TaskDetailView.tsx:145` — `mechanics={task.mechanic ?? 'WORD_FORMATION'}` → TaskDetailItem
- `task/ui/views/TasksBankView/TaskCard.tsx:76` — `mechanics={task.mechanic ?? null}` → TaskPreviewChips
- `task/ui/views/TasksBankView/TasksBankView.tsx:95,152,161,320` — фильтр банка: state `mechanics: TaskMechanic | null` → параметр запроса `mechanic`

### 4.2. Тип `ExamMechanicDropdownItem` — поле `mechanic` (имя корректное)

- `task/hooks/useExamMechanics.ts:8,18,52` — список в state `mechanics`
- `task/hooks/useCreateTask.ts:46` — `TaskExamContext.mechanic: ExamMechanicDropdownItem | null`
- `task/ui/widgets/TaskForm/TaskForm.tsx:120` — `selectedMechanic?.mechanic ?? mechanics` (effective-механика)
- `task/ui/widgets/TaskForm/TaskForm.tsx:190` — `mechanic.mechanic ?? 'WORD_FORMATION'` (fallback-механика из format_rules)
- `task/utils/validateTaskForm.ts:82` — `exam.mechanic`
- `task/utils/buildTaskPayload.ts:94` — `const mechanic = exam.mechanic`
- `task/utils/examFormat.ts:188` — синтетический `ExamMechanicDropdownItem { mechanic: baseMechanics }` (inferMechanicFallback)
- `task/types/ui/exam-format-fields.ts:11` — пропс `mechanic: ExamMechanicDropdownItem`

### 4.3. Тип `StudentWorkDetailResponse` — поле `mechanics` ❌ (переименовать в `mechanic`)

- Определение: `student/types/work.ts:55-56` (+ алиас `WorkMechanics = TaskMechanic`, work.ts:4; реэкспорт `student/types/models/index.ts:18-25`)
- `student/hooks/useWorkExecution.ts:74` — `workDetail?.mechanics === 'MATCHING'`
- `student/ui/views/StudentWorkExecutionView/StudentWorkExecutionView.tsx:56` — `isMatching`
- `student/ui/views/StudentWorkExecutionView/StudentWorkExecutionView.tsx:199` — `mechanics={workDetail.mechanics as TaskMechanic | null}` → TaskPreviewChips
- `student/ui/views/StudentWorkExecutionView/StudentWorkExecutionView.tsx:264,277` — ветки рендера `WORD_FORMATION` / `GAP_FILL`
- Мёртвый тип-близнец: `StudentWorkListItemResponse` (work.ts:11-31, тоже `mechanics`) — нигде не используется → удалить

### 4.4. Типы `ReportsAssignmentResponse` / `StudentWorkCard` — цепочка маппинга ❌/✅

- `reports/types/models/reports-assignment.ts:22` — `mechanic: TaskMechanic` ✅ (API-тип)
- `student/types/models/studentWorkCard.ts:20` — `mechanics?: TaskMechanic | null` ❌ UI-модель: переименовать в `mechanic`
- `student/utils/dashboardUtils.ts:18` — `mechanics: work.mechanics ?? null` ❌ **ошибка компиляции** → `mechanic: work.mechanic ?? null`
- `student/hooks/useMappedHomework.ts:10`, `student/hooks/useStudentDashboard.ts:23-32` — прогон маппера
- `reports/ui/base/ReportsAssignmentItem/ReportsAssignmentItem.tsx:53-54` — чтение `card.mechanics` + `TASK_MECHANICS_CHIP_LABELS[...]` → переименовать вслед за моделью

### 4.5. Типы отчётов `TaskReportRow` / `ExamTaskReportRow` — поле `mechanic` ✅

- `reports/utils/formatMechanic.ts:8` — `formatMechanic(mechanic: string | null)` (утилита подписи)
- `reports/ui/base/ReportsCompletedTable/ReportsCompletedTable.tsx:51` — `formatMechanic(row.mechanic)`
- `reports/ui/base/ReportsExamTable/ReportsExamTable.tsx:63` — `formatMechanic(row.mechanic)`

### 4.6. Типы `WorkReportDetailDto` / `WorkItemAnswerDto` ❌

- `reports/types/models/index.ts:21` — `WorkReportDetailDto.mechanic: TaskMechanic` — тип оставить (по В1 бэк добавит поле, см. Б4)
- `reports/types/models/index.ts:39` — `WorkItemAnswerDto.itemType: string` ❌ → переименовать в `mechanic`
- `reports/ui/widgets/ReportSummary/ReportSummary.tsx:31` — `report.mechanics ?? null` ❌ **ошибка компиляции** → `report.mechanic`
- `reports/ui/widgets/ReportPositionItem/ReportPositionItem.tsx:12` — `item.itemType === 'MATCHING'` → `item.mechanic`

### 4.7. Внутренние имена `mechanics` на фронте — переименовать в `mechanic` (решение В2)

- `CreateTaskFormState.mechanics` — `task/hooks/useCreateTask.ts:23` (state формы; в payload маппится в `mechanic` корректно)
- `task/ui/widgets/TaskForm/TaskForm.tsx:66,94,120,128` — state `mechanics`, деструктура `useExamMechanics`
- `task/utils/validateTaskForm.ts:127,132,140,146` — `form.mechanics`
- Пропсы виджетов `mechanics`: `TaskPreviewChips.tsx:12`, `TaskDetailItem.tsx:14,18`, `TaskItemCard/types/index.ts:9`, `task-mechanic-select.ts:5` (onChange)
- Справочники-коллекции (множественное число оправдано): `task/data/index.ts:17-46` (`TASK_MECHANICS_LABELS/OPTIONS/FILTER_OPTIONS/CHIP_LABELS`, `TEXT_REQUIRED_MECHANICS`, `needsText`)
- `useExamMechanics` → state `mechanics` — список ExamMechanicDropdownItem (оправдано: список сущностей)

---

## РЕЗУЛЬТАТЫ РЕФАКТОРИНГА (19.12.2026) ✅

### Выполнено

**Бэк (не закоммичено, оставлёно на ревью):**
- Б1: `TaskController.java:40` — query-параметр `mechanics` → `mechanic`; прокидка в `TaskService.getAllPaged`, `TaskSpecifications.byMechanics` → `byMechanic`
- Б2: `StudentWorkResponse.mechanic: List<String>` → `TaskMechanic` (заполнение `StudentWorkService.java:353` → `task.getMechanic()`)
- Б3: `StudentWorkDetailResponse.mechanic: List<String>` → `TaskMechanic` (заполнение `StudentExecutionService.java:581` → `task.getMechanic()`)
- Б4: в `WorkReportDetailDto` добавлено `mechanic: TaskMechanic`, заполняется в обоих builder-ах (`StudentExecutionService.java:408`, `TeacherReportService.java:134`)
- Дополнительно найдено и исправлено: `TeacherReportService.toItemAnswer` вообще не заполнял `mechanic` в `WorkItemAnswerDto` (в отчёте учителя механика пункта всегда была `null`) — добавлено в оба ветки билдера
- Локальные переменные `mechanics` → `mechanic` в сервисах (в `TaskService` `ExamMechanic mechanic` переименован в `examMechanic`, чтобы освободить имя для `TaskMechanic mechanic`)
- Устаревшие комментарии в DTO (StudentWork*, TaskReportRow, ExamTaskReportRow, WorkItemAnswerDto, ExamMechanicRequest/DropdownItem)
- Тестовые фикстуры под новую модель: `TaskItemAnswersTest` (пункты теперь обязаны иметь `task` с `task.mechanic`), `CompletedReportsServiceExamTest` (`.baseItemType` → `.mechanic`, `Task.builder()` без обязательного `mechanic`)

**Фронт (закоммичено в `9481b10 front: renaming mechanic`):**
- Слои 1–3: все переименования по типам, утилитам, хукам, компонентам (см. ШАГи 3–4)
- Мёртвый тип `StudentWorkListItemResponse` и алиас `WorkMechanics` удалены
- `WorkItemAnswerDto.itemType` → `mechanic`
- Убран мёртвый `itemType: 'MATCHING'` из `buildMatchingItems` (`buildTaskPayload.ts`)

**Зачистка (не закоммичено, оставлёно на ревью):**
- `taskItem.ts`: убран неиспользуемый параметр `_mechanic` у `createEmptyItem` (по provenance через git: он был мёртвым и до переименования — под именем `_mechanics`, та же lint-ошибка существовала в HEAD), каскадно убран из `createEmptyItems`, обновлены 5 вызовов в `TaskForm.tsx` / `TaskCreateView.tsx`

### Проверки

| Проверка | Результат |
|---|---|
| `tsc -b tsconfig.app.json --force` (рабочее дерево) | 1 ошибка: `auth/ResetPasswordForm:38 serverError` — **чужая, из коммита `134f077`**; на чистом HEAD её 3 (эта + 2 исправленные нами) |
| `eslint` по изменённым файлам (Node 18.20.8) | **0 ошибок**; 2 предупреждения `react-hooks/exhaustive-deps` (`useWorkExecution.ts:60`, `TasksBankView.tsx:136`) — **существовали в HEAD**, не связаны с рефакторингом |
| Бэк: `mvn test-compile` (JDK 21) | main + тесты компилируются |
| Бэк: `mvn test -Dtest='!BackendApplicationTests'` | 15 тестов: `CompletedReportsServiceExamTest` 3/3, `ExamScoreCalculatorTest` 9/9, `TaskItemAnswersTest` 3/3 — **все зелёные** |
| Бэк: `BackendApplicationTests.contextLoads` | падает и **до** правок: `MailSenderAutoConfiguration` — окружение/зависимости, к рефакторингу отношения не имеет |
| Сверка хвостов ШАГ 2Б | все 4 пункта на месте: `TaskController:40`, `StudentWorkResponse:44`, `StudentWorkDetailResponse:45`, `WorkReportDetailDto:35` |

### Осталось вне этого прохода (не блокирует)

1. **`npm run type-check` сломан**: `tsc --noEmit` по корневому solution-tsconfig (`"files": []`) ничего не проверяет → заменить на `tsc -b`. (Из-за этого разрывы контракта не ловились; я его в правки не вносил — скрипт в `package.json`.)
2. `auth/ResetPasswordForm` → `AuthTriangleFormLayout` проп `serverError` (коммит `134f077`) — чинить в auth-проходе.
3. 2 предупреждения `exhaustive-deps` (см. выше) — существовали раньше.
4. `StudentWorkService.completeWork` типизирован `StudentWorkDetailResponse`, бэк отдаёт `StudentWorkCompleteResponse` — расхождение не про mechanic, чинить отдельно.
5. `StudentWorkService.getWorkSummary` — метод не вызывается ниоткуда.
6. `../backend/README.md` всё ещё описывает старый контракт (`item_type`, `ItemType`, примеры JSON с `"itemType"`) — нужен отдельный проход по докам.
7. `TaskReportRow` / `ExamTaskReportRow` / `WorkItemAnswerDto.mechanic` остались `String` в бэке (заполняются `TaskMechanic.name()`) — на проводе это идентично enum-у, при желании ужесточить до `TaskMechanic`.

---
