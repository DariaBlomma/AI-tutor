### Контекст

Реализуем согласованный план прав из `docs/roles-permissions-plan.md`. База уже есть: админ на бэке — надмножество учителя (`CustomUserDetails` выдаёт `ROLE_TEACHER`), ownership-проверки в основных сервисах есть. Нужно: (а) везде добавить админу обход ownership, (б) закрыть лексические темы за админом, (в) блокировать правку курса/урока учителем, когда курс уже назначен ученикам, (г) скрыть кнопки на фронте.

### Бэкенд

1. **`security/SecurityUtils.java`** (новый): `isAdmin()` — проверка `ROLE_ADMIN` из SecurityContext (прецедент уже есть: AudioFileService/ImageFileService читают SecurityContext напрямую).

2. **Общий хелпер владения учеником**: `assertTeacherOwnsStudent` продублирован в 6 местах (TaskService, VocabularyService, StudentWorkService ×2, SpeakingReviewService, CompletedReportsService, TeacherReportService). Вынести в общий метод + bypass для админа (админ видит всех учеников). Отчёты/проверка уже завязаны на привязку `student_profiles.teacher_id` — с bypass они автоматически станут «свои ученики / админ все», что и требует план.

3. **`TopicController`/`TopicService`** (`/topics`): create/update/delete — только админ (иначе AccessDenied → 403). Чтение — всем учителям (используется в фильтрах и формах).

4. **`TaskService`**: `findOwnedActiveTask` → «владелец или админ» (update, delete, updateTaskCourseIds). Проверку `isContentLocked` при update не меняем.

5. **`CourseService`**: 
   - `findOwnedActiveCourse` → владелец или админ;
   - для учителя-владельца при update/delete: если у курса есть ученики (`course_students`) — 400 «Курс назначен ученикам — правка недоступна»;
   - `applyStudents`: проверку «ученик не привязан к вам» для админа не применять (админ может добавить любого);
   - `getAll`: админ — все курсы (учитель — свои, как сейчас).

6. **`LessonService`**: `assertOwnedByTeacher` (через `course.teacher`) → владелец курса или админ; для учителя — только если курс ещё без учеников.

7. **`TheoryService`** (строка ~94): проверка «Блок теории принадлежит другому учителю» → владелец или админ (согласовано).

8. **`TeacherService.getMyStudents`**: админ → все ученики (учитель — свои, как сейчас).

### Фронтенд

- **`TasksBankView`**: `canManage = isTeacher && (task.createdById === currentUserId || isAdmin)`; кнопки «Лексические темы»/«Грам. типы» в фильтрах — только для админа (сейчас — для любого учителя).
- **`/tasks-bank/topics.tsx`**: guard `hasTeacherAccess()` → `hasAdminAccess()` (grammar-types уже так).
- **`TaskForm`**: inline-создание топиков и грам-типов (creatable-селекты) — только админ (иначе учитель упрётся в 403 бэка).
- **`CourseCatalogView`**: `canManage` → владелец или админ (админ видит все курсы — из бэка).
- **`CourseDetailView`**: «Добавить урок» — владелец курса или админ.
- **Pencil урока** (`LessonLessonItem` / `LessonBuilderView`) — по той же схеме.
- **Словари**: экран `/courses/dictionaries` — прототип без CRUD/назначения на бэке; ничего не блокируем, правила применятся, когда фича дойдёт до бэка (записано в плане).
- Не трогаем: профили/приглашение (уже «любой учитель»), отчёты (уже «свои», админ увидит всех через bypass), страницу грам-типов.

### Тесты и проверки

- Затронутые места оформить по `frontend/FRONTEND_CODE_STYLE.md`.
- Backend: unit-тесты сервисов обновить; админ-кейсы — через заглушку SecurityContext (`SecurityContextHolder` с ROLE_ADMIN). Полный Spring-контекст не поднимаем (как всегда).
- `mvn test` (JDK 21); `vitest run` + `eslint` + `vite build` (Node 20/18 из `frontend/`).
- Живую проверку в браузере/БД — за тобой.

### Риски/примечания

- Роль берётся из JWT-клейма без похода в БД — смена роли роли у пользователя применится после обновления токена (сейчас так и есть для `/admin/**`).