# План реализации: Таблица выполненных заданий на странице «Отчёты»

## 1. Краткое описание
Реализовать табличное представление выполненных заданий на странице `/reports` внутри таба-фильтра «Завершено».

В текущей итерации:
- Реализуется только таблица для обычных заданий.
- Вкладка «Экзамен» получает текстовую заглушку.
- Уроки в этой задаче не реализуются.

## 2. UI/UX Решения

### 2.1 Переключатель режимов
Вверху страницы (над фильтрами времени) добавить Switch (или Segmented Control) для переключения между:
- Обычные задания (активен по умолчанию)
- Экзамен (заглушка «Раздел в разработке»)

### 2.2 Фильтры времени
Используем существующие чипы (Месяц / Год / Всё время). Логика и состояние не меняются.

### 2.3 Таблица обычных заданий
- Группировка по месяцам (от новых к старым).
- В подзаголовке месяца выводится «Средний %» за этот месяц.
- Внутри месяца строки группируются по механике и темам, сортируются по алфавиту по названию механики.
- Если задание решалось несколько раз в месяц, оно отображается одной строкой, а даты и результаты перечисляются списком внутри ячеек.

### 2.4 Drill-down
Клик по конкретной дате в таблице открывает существующую страницу детального отчёта:
- Для студента: /student/work/{workId}/report
- Для учителя: /teacher/work/{workId}/report

Вся строка целиком не кликабельна — только ячейка с датой.

### 2.5 Пустые состояния и ошибки
- Нет данных: «За этот период заданий не было».
- Ошибка сети: «Ошибка загрузки данных» + кнопка «Повторить».

## 3. Backend Требования

### 3.1 Новые эндпоинты
Создать отдельные эндпоинты для завершенных заданий (без пагинации, отдаём все данные за период сразу):
- GET /api/student/reports/completed — для студента, ID берётся из токена.
- GET /api/teacher/reports/{studentId}/completed — для учителя, с проверкой привязки ученика.

### 3.2 Логика агрегации на бэке
- Бэкенд сам группирует задания по месяцам и считает averagePercent за месяц.
- Числитель дроби (correctItems): количество пунктов (StudentWorkItemProgress) со статусом SOLVED (решено верно).
- Знаменатель дроби (totalItems): общее количество пунктов в задании.
- Сортировка строк внутри месяца: по алфавиту по названию механики (mechanic).

### 3.3 Сущности и репозитории
- Использовать существующую сущность StudentWork (поля completedAt, totalItems, task, student).
- Использовать существующую сущность StudentWorkItemProgress (поле status для подсчёта SOLVED).
- Добавить в StudentWorkItemProgressRepository метод подсчёта правильных пунктов: countByStudentWorkIdAndStatus(workId, SOLVED).

## 4. Frontend Требования

### 4.1 Компоненты
- Создать компонент CompletedTasksTable (или адаптировать существующий).
- Создать компонент MonthGroupHeader для отображения месяца и «Средний %».
- Создать компонент TaskRow для строки задания (с поддержкой списка попыток внутри ячеек).

### 4.2 Хуки/Сервисы
- Создать useCompletedReports хук, который вызывает нужный эндпоинт в зависимости от роли и выбранного studentId.
- Передавать в запрос выбранный период (из существующих чипов времени).

### 4.3 Роутинг
Клик по дате → navigate на существующие роуты детальных отчётов.

## 5. API Контракт и Маппинг Полей

Бэкенд возвращает следующую JSON-структуру. Ниже приведено строгое сопоставление новых полей с существующим DTO StudentWorkResponse и сущностями.

### 5.1 JSON Response Schema

{
  "months": [
    {
      "year": 2026,
      "month": 11,
      "averagePercent": 67,
      "rows": [
        {
          "mechanic": "GAP_FILL",
          "grammarTypes": ["Present Simple"],
          "topics": ["Family"],
          "levels": ["A1"],
          "attempts": [
            {
              "workId": 101,
              "completedAt": "2026-11-06T15:30:00Z",
              "correctItems": 2,
              "totalItems": 3,
              "percent": 67
            },
            {
              "workId": 105,
              "completedAt": "2026-11-24T10:00:00Z",
              "correctItems": 3,
              "totalItems": 3,
              "percent": 100
            }
          ]
        }
      ]
    }
  ]
}

### 5.2 Маппинг полей (Новое поле → Источник в текущем коде)

| Новое поле в DTO | Источник в StudentWorkResponse / Entity | Тип | Примечание / Логика преобразования |
|---|---|---|---|
| year | completedAt (year part) | int | Извлекается из даты завершения. |
| month | completedAt (month part) | int | 1-12. |
| averagePercent | Вычисляется на бэке | int | Среднее арифметическое percent всех строк за месяц. |
| mechanic | itemTypes.get(0) из StudentWorkResponse | String | Механика задания. Берём первый элемент массива строк. |
| grammarTypes | taskTypes → name из StudentWorkResponse | List<String> | Извлекаем только name из списка объектов TaskTypeResponse. |
| topics | topics → name из StudentWorkResponse | List<String> | Извлекаем только name из списка объектов TopicResponse. Может быть пустым. |
| levels | levels из StudentWorkResponse | List<String> | Массив строк (CEFR). |
| attempts | Группировка по taskId | List<Attempt> | Массив попыток одного задания в рамках месяца. |
| ↳ workId | id из StudentWorkResponse | Long | ID работы для drill-down. |
| ↳ completedAt | completedAt из StudentWorkResponse | Instant | Дата и время завершения попытки. |
| ↳ correctItems | COUNT StudentWorkItemProgress | int | Считаем количество записей в StudentWorkItemProgress для данного workId, где status == SOLVED. Не использовать completedItems из старого DTO (он считает все решённые, а нам нужны только правильные). |
| ↳ totalItems | totalItems из StudentWorkResponse | int | Общее количество пунктов. |
| ↳ percent | Вычисляется на бэке | int | (correctItems / totalItems) * 100, округлить до целого. |

## 6. Пошаговый план для ИИ-агента

### Шаг 1: Backend — DTO и Маппинг
1. Создать новые DTO классы: CompletedReportsResponse, MonthReport, TaskReportRow, TaskAttempt.
2. Реализовать маппинг из StudentWork и StudentWorkItemProgress в новые DTO согласно таблице маппинга выше.
3. Написать логику подсчёта correctItems через запрос к репозиторию StudentWorkItemProgressRepository (countByStudentWorkIdAndStatus(workId, SOLVED)).

### Шаг 2: Backend — Эндпоинты и Сервис
1. Создать StudentReportsController (или добавить в существующий) с методом getCompletedReports.
2. Создать TeacherReportsController с методом getCompletedReports(@PathVariable studentId).
3. В сервисе реализовать логику:
   - Фильтрация по периоду (Month/Year/All).
   - Фильтрация по статусу COMPLETED.
   - Группировка по месяцам (Year, Month).
   - Внутри месяца группировка по taskId (чтобы собрать attempts).
   - Сортировка строк внутри месяца по алфавиту по mechanic.
   - Подсчёт averagePercent для каждого месяца.

### Шаг 3: Frontend — Типы и API
1. Создать TypeScript интерфейсы для нового JSON контракта (CompletedReportsResponse, MonthReport, TaskReportRow, TaskAttempt).
2. Добавить методы в API сервис (getStudentCompletedReports, getTeacherCompletedReports).
3. Создать хук useCompletedReports(period, studentId?).

### Шаг 4: Frontend — UI Компоненты
1. Добавить Switch (Обычные / Экзамен) в шапку страницы /reports.
2. Реализовать компонент таблицы:
   - Рендер заголовков месяцев с averagePercent.
   - Рендер строк заданий (маппинг массивов grammarTypes и topics в строку через запятую для отображения в ячейке).
   - Рендер списка попыток внутри ячеек «Дата» и «Результат».
3. Реализовать обработку клика по дате → переход на роут детального отчёта.
4. Реализовать пустые состояния и состояние ошибки.

## 7. Критерии приёмки (Definition of Done)

- [ ] Переключатель «Обычные/Экзамен» работает, на «Экзамен» показывается заглушка.
- [ ] Таблица обычных заданий корректно группирует данные по месяцам.
- [ ] В заголовке месяца корректно отображается средний процент.
- [ ] Строки внутри месяца отсортированы по алфавиту по механике.
- [ ] Повторные попытки одного задания отображаются в одной строке.
- [ ] Клик по дате открывает страницу детального отчёта.
- [ ] Пустые состояния и ошибки обрабатываются корректно.
- [ ] Код проходит npx tsc --noEmit и npm run lint.