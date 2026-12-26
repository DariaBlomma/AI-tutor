# FRONTEND CODE STYLE (TutorAI)
Инструкция для ИИ-рефакторинга. Читать сверху вниз. Дерево и таблицы — обязательны к исполнению.

## 0. ЗОЛОТЫЕ ПРАВИЛА (нарушение = переделать)
1. Файл .tsx = ТОЛЬКО JSX + вызовы хуков + минимальные props/state.
   - логика с React (fetch, подписки, эффекты) -> hooks/useX.ts
   - чистые функции без React (формат, подсчёт, маппинг, валидация) -> utils/
2. Типы НЕ объявлять в .tsx. Типы живут ТОЛЬКО в types/ на уровне модуля
   (например, teacher/types/). В доменных компонентах (views/widgets/base/layouts)
   папки types/ ЗАПРЕЩЕНЫ. (Исключение: локальный types/ допустим только внутри
   shared-компонентов). Импорт типов — из barrel types/ модуля, а НЕ из файла верстки.
   ГРУППИРОВКА: семантически связанные типы (DTO, Props, фильтры, формы) объединять
   в ОДИН файл по смыслу/домену, а НЕ создавать отдельный файл на каждый тип.
   Пример: все типы для TeacherHomeView -> teacher-home-view.ts (не teacher-name.ts + teacher-id.ts).
3. Папки lib/ и components/ ЗАПРЕЩЕНЫ. Хелперы -> utils/, компоненты -> ui/.
4. barrel index.ts создаётся ТОЛЬКО в папках, группирующих .ts-файлы
   (types, hooks, services, data, utils). В папках верстки
   (views/widgets/base/layouts) index.ts НЕ создаём — импорт компонента по полному пути.
5. Имя доменной папки = ЕДИНСТВЕННОЕ число = префикс её компонентов:
   student/ -> Student*, teacher/ -> Teacher*, user/ -> User*, auth/ -> Auth*, task/ -> Task*.
   (tasks/ переименовать в task/.)
6. Компонент доменного модуля всегда начинается с префикса модуля. В shared/ — без префикса.
7. Моки запрещены на готовых страницах; временная вёрстка с моками — только под SHOW_TMP_DATA.
8. Импорты вне текущей папки — через алиас @/. Относительные — только внутри одной папки.
9. КРИТЕРИЙ shared/ vs домен: компонент идёт в shared/ ТОЛЬКО если он семантически
   универсален (не зависит от доменной логики). НЕ смотреть на количество использований —
   смотреть на смысл. Компонент с доменными данными/логикой остаётся в модуле, даже если
   переиспользуется. Компонент без доменной специфики идёт в shared/, даже если используется
   в одном месте.

## 1. ДЕРЕВО src/
src/
├── main.tsx
├── App.tsx
├── routeTree.gen.ts            # генерируется, НЕ трогать
├── routes/                     # только файлы маршрутов TanStack, тонкие
│   ├── __root.tsx              # guard (loader) + LayoutRoot + <Outlet/>
│   └── *.tsx                   # рендерят view из доменных модулей, логики здесь нет
├── shared/                     # общее между доменами (без префиксов)
│   ├── ui-kit/                 # BaseInputText, BaseInputPassword, Loader, BaseCard...
│   ├── icons/                  # IconHome, IconReports... (size через width/height props)
│   ├── widgets/                # AppBottomNav, AppSidebar...
│   ├── layouts/                # LayoutRoot, AuthTriangleFormLayout...
│   ├── services/               # AuthService (checkSession, refresh, logout)...
│   ├── utils/                  # общие чистые функции
│   └── types/                  # общие типы (кроме доменных)
├── auth/
├── user/                       # здесь живёт UserRole (реэкспорт, НЕ в auth/types)
├── student/
├── teacher/
└── task/                       # было tasks/ -> переименовать

## 2. ДЕРЕВО доменного модуля (пример teacher/; так же student/, auth/, user/, task/)
teacher/
├── hooks/                      # .ts, barrel index.ts
│   ├── useTeacherName.ts
│   ├── useTeacherReports.ts
│   └── index.ts
├── services/                   # .ts, barrel index.ts; путь-константа внутри сервиса
│   ├── TeacherReportsService.ts   # const REPORTS_PATH = '/teacher/reports'
│   └── index.ts
├── types/                      # .ts, barrel ВЛОЖЕННЫЙ (низ -> вверх)
│   ├── models/                 # DTO с бэка (зеркалят Java-DTO); связанные типы в ОДНОМ файле
│   │   ├── teacher-report.ts      # kebab-case: TeacherReport + TeacherReportStatus + TeacherReportFilters
│   │   └── index.ts               # barrel
│   ├── ui/                     # чисто фронт: опции дропдаунов, составные из моделей, Props
│   │   ├── teacher-home-view.ts   # export type TeacherHomeViewProps + связанные типы
│   │   └── index.ts               # barrel
│   ├── forms.ts                # типы форм (один файл на все формы модуля)
│   └── index.ts                # export * from './models'; './ui'; './forms'
├── data/                       # константы/переменные/объекты модуля (БЕЗ функций);
│   ├── nav-items.ts            # моки внутри — только под SHOW_TMP_DATA; barrel
│   └── index.ts
├── utils/                      # чистые функции модуля (без React); barrel
- │   ├── format-report.ts
+ │   ├── report-utils.ts         # группировка связанных функций в одном файле
  │   └── index.ts
└── ui/                         # 4 папки; НЕТ components/, НЕТ lib/, НЕТ вложенных widgets/,
                                # НЕТ types/ внутри
    ├── views/                  # страницы по URL, суффикс View
    │   └── TeacherHomeView/
    │       ├── TeacherHomeView.tsx        # БЕЗ index.ts
    │       └── TeacherHomeView.module.scss
    ├── widgets/                # блок С логикой (API/фильтрация/навигация);
    │   │                     # ВСЕГДА на уровне ui/widgets/, НЕ внутри views/
    │   └── TeacherStatCards/
    │       ├── TeacherStatCards.tsx       # БЕЗ index.ts
    │       └── TeacherStatCards.module.scss
    ├── base/                   # карточка/чип/прогресс-бар БЕЗ логики
    │   └── TeacherAssignmentItem/
    │       ├── TeacherAssignmentItem.tsx
    │       └── TeacherAssignmentItem.module.scss
    └── layouts/                # обёртка/сетка/шаблон БЕЗ логики, суффикс Layout
        └── TeacherDashboardLayout/
            ├── TeacherDashboardLayout.tsx
            └── TeacherDashboardLayout.module.scss

# Примечания к дереву:
# - В доменных модулях (teacher/, student/ и т.д.) папки types/ внутри
#   ui/views, ui/widgets, ui/base, ui/layouts ЗАПРЕЩЕНЫ. Все типы (включая Props)
#   выносятся в teacher/types/ui/ или teacher/types/models/.
# - Вложенные widgets/ внутри views/ ЗАПРЕЩЕНЫ. Все виджеты — только в ui/widgets/ модуля.
# - shared-компонент со своими типами/данными: shared/widgets/AppBottomNav/
#   содержит AppBottomNav.tsx + types/ + data/ (types/ и data/ имеют barrel, корень папки — нет).

## 3. КУДА ПОЛОЖИТЬ КОМПОНЕНТ (решать по таблицам, не на глаз)

### 3.1. КРИТЕРИЙ: shared/ или доменный модуль?
| Критерий | shared/ | доменный модуль (teacher/, student/, etc.) |
|----------|---------|-------------------------------------------|
| Зависит от доменных типов (TeacherReport, StudentHomework)? | ❌ нет | ✅ да |
| Использует доменные хуки/сервисы (useTeacherReports, getCourses)? | ❌ нет | ✅ да |
| Имеет доменный контекст в названии/логике (Teacher*, Student*)? | ❌ нет | ✅ да |
| Универсален по смыслу (карточка-обёртка, лоадер, бейдж, инпут)? | ✅ да | ❌ нет |
| Работает с примитивами/общими DTO (string, number, Date)? | ✅ да | ❌ нет |

### Примеры:
- `BaseCard` (просто обёртка со стилями) → `shared/ui-kit/` ✅
- `ReportCard` (показывает данные отчёта учителя) → `teacher/ui/widgets/` ✅
- `StatusBadge` (просто цветной бейдж со статусом) → `shared/ui-kit/` ✅
- `TeacherStatusBadge` (статус учителя со специфичной логикой) → `teacher/ui/base/` ✅
- `Loader` (универсальный спиннер) → `shared/ui-kit/` ✅
- `HomeworkLoader` (лоадер с текстом "Загружаем домашку...") → `student/ui/base/` ✅

### 3.2. Таблица размещения компонентов:
| Что это                                  | Куда                         | Суффикс/префикс            |
|------------------------------------------|------------------------------|----------------------------|
| страница по URL                          | ui/views/                    | View                       |
| блок, который дергает API / фильтрует /  | ui/widgets/                  | префикс домена             |
|   навигирует / имеет бизнес-логику        |                              |                            |
| переиспользуемая карточка/чип/бар БЕЗ    | ui/base/                     | Item/Bar/Chip + префикс    |
|   логики                                 |                              |                            |
| переиспользуемая обёртка/сетка/шаблон    | ui/layouts/                  | Layout                     |
| инпут/кнопка/универсальный атом          | shared/ui-kit/               | без префикса               |
| иконка                                   | shared/icons/                | Icon + без префикса        |
| глобальный виджет (нижняя навигация)     | shared/widgets/              | без префикса               |

# Разграничения:
# - переиспользуется ТОЛЬКО вёрстка -> layouts, а не widgets.
# - есть логика/фильтрация -> widgets, а не base.
# - если только вёрстка переиспользуется между доменами -> shared/layouts.
# - КОМПОНЕНТ УНИВЕРСАЛЕН ПО СМЫСЛУ -> shared/, даже если используется в одном месте.
# - КОМПОНЕНТ ИМЕЕТ ДОМЕННУЮ СПЕЦИФИКУ -> доменный модуль, даже если переиспользуется.

## 4. ИМЕНОВАНИЕ (по типу файла)
| Тип файла            | Регистр        | Пример                       | barrel? | Группировка |
|----------------------|----------------|------------------------------|---------|-------------|
| компонент .tsx       | PascalCase     | TeacherHomeView.tsx          | нет     | —           |
| стиль .module.scss   | PascalCase     | TeacherHomeView.module.scss  | нет     | —           |
| хук .ts              | camelCase useX | useTeacherReports.ts         | да      | один хук = один файл |
| сервис .ts           | PascalCase     | TeacherReportsService.ts     | да      | один сервис = один файл |
| тип .ts              | kebab-case     | teacher-report.ts            | да      | ВСЕ связанные типы в одном файле |
| утилита .ts          | kebab-case     | report-utils.ts               | да      | группировка по смыслу/домену в один файл |
| данные/конфиг .ts    | kebab-case     | nav-items.ts                 | да      | связанные константы в одном файле |
| константы-значения   | UPPER_SNAKE    | REPORTS_PATH, SHOW_TMP_DATA  | —       | —           |
| тип пропсов          | PascalCase     | TeacherHomeViewProps         | —       | в файле компонента (teacher-home-view.ts) |

# ПРАВИЛО ГРУППИРОВКИ ТИПОВ:
# - Один файл = одна семантическая группа (например, teacher-report.ts содержит
#   TeacherReport, TeacherReportStatus, TeacherReportFilters).
# - НЕ создавать teacher-name.ts, teacher-id.ts, teacher-role.ts — это один файл
#   teacher.ts или teacher-common.ts.
# - Исключение: если файл становится >200 строк, можно разделить на
#   teacher-report-core.ts и teacher-report-filters.ts.

# ПРАВИЛО ГРУППИРОВКИ УТИЛИТ:
# - Один файл = одна семантическая группа функций (например, report-utils.ts содержит
#   formatDate, calcTotal, mapStatus).
# - НЕ создавать format-date.ts, calc-total.ts, map-status.ts — это один файл report-utils.ts.
# - Исключение: если файл становится >200 строк, можно разделить на логические части.

## 5. ИМПОРТ / ЭКСПОРТ
- Компонент: import { TeacherHomeView } from '@/teacher/ui/views/TeacherHomeView/TeacherHomeView.tsx'
  (полный путь С расширением .tsx, БЕЗ barrel в папке верстки).
- Тип: import type { TeacherReport } from '@/teacher/types' (через barrel types/).
  UserRole: import type { UserRole } from '@/user/types' (владелец домена — user, не auth).
- Хук/сервис/утилита: через barrel модуля (import { useTeacherName } from '@/teacher/hooks').
- Внутри одной папки — относительный путь; всё остальное — @/.
- Циклических импортов типов избегать: тип живёт у владельца домена.
- ПРАВИЛО РАСШИРЕНИЙ: При импорте конкретного файла расширение ОБЯЗАТЕЛЬНО
  (.tsx для компонентов, .ts для хуков/сервисов/утилит/типов).
  При импорте через barrel-папку (директорию) расширение не указывается.

### 5.1. ПРАВИЛА БАРРЕЛЬ-ФАЙЛОВ (index.ts)

**Синтаксис:**
- В barrel-файле использовать ТОЛЬКО `export * from './file'`.
- ЗАПРЕЩЕНО использовать именованный экспорт: `export { Type1 } from './file1'`.
- Каждый файл в папке ОБЯЗАН быть подключён к barrel через `export *`.

**Правильно:**
```typescript
// types/models/index.ts
export * from './teacher-report';
export * from './student-work';
```

**Неправильно:**
```typescript
// ❌ Именованный экспорт
export { TeacherReport } from './teacher-report';
export { StudentWorkResponse } from './student-work';

// ❌ Файл не подключён к barrel
export * from './student-work';
```

**Правило полноты:**
- Barrel-файл должен содержать `export *` для КАЖДОГО .ts-файла в папке.
- При создании нового файла в папке СРАЗУ добавляй его в barrel.
- Если в папке 3 файла — в barrel должно быть 3 строки `export *`.

**Исключение:**
- В папках верстки (ui/views/, ui/widgets/, ui/base/, ui/layouts/) barrel НЕ создаётся.
- Импорт компонента — по полному пути с расширением .tsx.

## 6. ДАННЫЕ И СОСТОЯНИЕ
- data/: константы, переменные, объекты модуля. БЕЗ функций (функции -> utils/).
  Моки внутри data/ — только под SHOW_TMP_DATA.
- SHOW_TMP_DATA=true -> показывать мок из data/, false -> скрывать до реализации.
- Роли и id брать из токена/сервиса; отдельных эндпоинтов «узнать свою роль» нет.
- Глобальные элементы (AppBottomNav) — в LayoutRoot, активный пункт через useLocation.

## 7. СТИЛИ И UI-KIT
- Стили только CSS-модули (*.module.scss), после рефакторинга удалять неиспользуемые правила.
- Темовые переменные: --p, --pd, --bg, --c1, --c3, --r. Палитры страниц/макетов унифицированы.
- Все инпуты — из shared/ui-kit (BaseInputText, BaseInputPassword). Ошибку поля рендерит сам
  инпут; серверные ошибки — в слот notice лэйаута. Плейсхолдеры на русском.
- Размер иконок — только пропсами width/height (со значениями по умолчанию).

## 7.1. DRY / SOLID И ПЕРЕЧИСЛЕНИЯ
- DRY: одна логика/константа/подпись — одно место. Дублирующийся код выносится в utils/
  (функции), data/ (константы) или shared/ (компонент). Подписи и опции дискретных значений
  не переобъявляются в каждом использовании — один источник (см. EXECUTION_VARIANT_LABELS).
- SOLID:
  - S: компонент/хук/функция отвечают за одно; .tsx не содержит ни логики, ни типов.
  - O: поведение расширяется пропсами/конфигом (опции, labels-Record), а не правкой тела
    и не ветками if на каждое новое значение.
  - L/D: зависеть от типов через barrel types/ и контрактов (DTO), а не от реализаций;
  фронт типы дискретных значений зеркалят enum бэкенда.
- ПЕРЕЧИСЛЕНИЯ (дискретные значения): использовать `enum` (или типизированный объект
  через `as const` + `typeof`), а НЕ `type SomeName = 'STR1' | 'STR2'`.
  Значения зеркалят Java-enum бэкенда; новые string-union'ы для дискретных значений
  не заводить. Подписи UI — `Record<Enum, string>` рядом с утилитами значения
  (образец: task/utils/task-status.ts, task/utils/execution-variant.ts).

## 7.2. DRY / SOLID: ДЕКОМПОЗИЦИЯ И ОТВЕТСТВЕННОСТЬ

### 7.2.1. ИЗМЕРИМЫЕ КРИТЕРИИ ДЕКОМПОЗИЦИИ
Файл подлежит обязательному разбиению, если выполняется ЛЮБОЕ из условий:
- `.tsx` > **200 строк**;
- `.tsx` содержит **> 2 `useEffect`**;
- `.tsx` содержит **> 3 независимых `useState`**;
- компонент принимает **> 5 пропсов**.

### 7.2.2. РАЗДЕЛЕНИЕ НА «УМНЫЕ» И «ГЛУПЫЕ» КОМПОНЕНТЫ (SRP)

| Уровень | Роль | Хуки данных | Пропсы |
|---------|------|-------------|--------|
| `ui/widgets/` | **УМНЫЙ** (Smart / Container) | ✅ вызывает сам (`useTeacherReports` и т.п.) | принимает только конфигурацию/контекст |
| `ui/views/` | **КОМПОНОВЩИК** (Orchestrator) | ⚠️ только для сквозной логики страницы (общие фильтры, связь виджетов) | — |
| `ui/base/`, `shared/ui-kit/` | **ГЛУПОЙ** (Presentational) | ❌ запрещены хуки данных/API | ✅ ВСЁ через пропсы (данные + колбэки) |

**Правило:** виджет самодостаточен — сам забирает данные через хук, сам управляет своим состоянием (фильтры, пагинация, лоадер). Страница (`view`) только расставляет виджеты в сетке.

### 7.2.3. ТРИГГЕРЫ DRY (когда выносить)
- Один и тот же JSX-фрагмент повторяется **2+ раза** → вынести в `ui/base/` или `ui/widgets/`.
- Одна и та же чистая логика (маппинг, фильтрация, форматирование) встречается **2+ раза** → вынести в `utils/`.
- Одинаковый паттерн работы с состоянием (загрузка + ошибка + данные) → вынести в кастомный хук `hooks/`.
- Подписи/опции дискретных значений объявлены в нескольких местах → один источник в `utils/` или `data/` (см. раздел 7.1).

### 7.2.4. ISP ДЛЯ ПРОПСОВ (Interface Segregation)
- **ЗАПРЕЩЕНО** пробрасывать в компонент весь стейт родителя (prop drilling всего объекта).
- Если пропсов **> 5** — сгруппировать связанные в объект-конфиг (например, `filters: { date, status }`) ИЛИ использовать `children` / именованные слоты.
- Компонент должен получать **только то, что реально использует**.

### 7.2.5. ЗАПРЕТ «БОЖЕСТВЕННЫХ» ХУКОВ (God Hooks)
- Один хук = одна ответственность. Если `useTeacherData` делает и fetch отчётов, и fetch профиля, и валидацию форм — его нужно разделить на `useTeacherReports`, `useTeacherProfile`, а валидацию вынести в `utils/`.
- Хук не должен знать про UI (не возвращает JSX, не вызывает `useNavigate` без явной необходимости).

### 7.2.6. DIP ВО VIEW (Dependency Inversion)
- `ui/views/` и `ui/base/` **не импортируют сервисы напрямую**.
- Источник данных для View — это виджеты (они сами вызывают хуки) ИЛИ хук уровня страницы (для сквозной логики).
- Сервисы импортируют **только хуки из `hooks/`**.

## 8. РОУТИНГ И GUARD
- Единый guard в loader __root.tsx: нет сессии -> /auth/login; есть сессия + любой /auth* -> /;
  на / рендер по роли (учитель -> TeacherHomeView, иначе -> StudentHomeView).
- Локальные дублирующие редиректы в страницах запрещены.
- Проверка сессии при входе — AuthService.checkSession() (валидация + refresh).
- Пути фронта зеркалят зоны API бэка (/teacher/** -> фронтовый /teacher/reports).

## 9. ЧЕК-ЛИСТ ПЕРЕД СОЗДАНИЕМ ФАЙЛА (проходить по пунктам)
1. Это компонент или хук/сервис/тип/утилита/данные?
2. Компонент? -> есть префикс домена (или это shared без префикса)? верный суффикс
   (View/Layout/Item/Widget)?
   КРИТЕРИЙ shared/: компонент универсален по смыслу (не зависит от доменных типов/хуков)?
   -> shared/. Компонент имеет доменную специфику? -> доменный модуль.
   НЕ смотреть на количество использований — смотреть на семантику.
3. Компонент? -> положить в ui/{views,widgets,base,layouts}/<Name>/<Name>.tsx + .module.scss,
   index.ts НЕ создавать. Виджеты — ТОЛЬКО в ui/widgets/ модуля, НЕ внутри views/.
4. Тип? -> DTO бэка в types/models/, фронт-тип/Props в types/ui/, форма в types/forms.ts;
   kebab-case; barrel на месте; НЕ объявлять в .tsx; НЕ создавать папку types/ внутри ui/;
   ГРУППИРОВАТЬ семантически связанные типы в ОДИН файл (не один тип = один файл).
5. Есть логика с React? -> hooks/useX.ts. Чистая функция? -> utils/
(группировать связанные функции в один файл по смыслу/домену).
Константа/объект? -> data/.
6. Импорт вне папки через @/; типы через barrel types/;
   импорт конкретного файла — всегда с расширением (.tsx для верстки, .ts для логики/типов).
7. Нет lib/, нет components/, нет вложенных widgets/, нет types/ внутри ui/,
   нет моков вне SHOW_TMP_DATA, нет папки во множественном числе.
8. **SRP-проверка:** `.tsx` делает только одну вещь (рендерит UI)? Вся бизнес-логика и сайд-эффекты вынесены в хуки? Файл ≤ 200 строк, ≤ 2 `useEffect`, ≤ 3 `useState`?
9. **DRY-проверка:** Нет дублирования кода > 5 строк внутри файла или между файлами модуля? Если есть → `utils/` (функции) / `data/` (константы) / `ui/base/` (JSX-фрагмент).
10. **ISP-проверка:** У компонента ≤ 5 пропсов? Если больше — использована группировка в объект-конфиг или `children`?
11. **Граница «умный/глупый»:** 
    - Это `ui/widgets/`? → имеет право вызывать хук и сам забирать данные.
    - Это `ui/base/` или `shared/`? → строго через пропсы, никаких хуков данных.
    - Это `ui/views/`? → только компоновка виджетов; хук — только для сквозной логики страницы.

## 10. АНТИПАТТЕРНЫ (так НЕ делать)
- ❌ fetch/useEffect в теле компонента.  ✅ useTeacherReports() в hooks/.
- ❌ interface Props внутри .tsx.        ✅ types/ui/teacher-home-view.ts.
- ❌ student/ui/components/...          ✅ student/ui/widgets/ или base/.
- ❌ student/lib/format.ts              ✅ student/utils/format.ts.
- ❌ views/HomeworkView/index.ts        ✅ импорт по полному пути, barrel только для .ts-папок.
- ❌ tasks/                             ✅ task/.
- ❌ ReportTaskPreview в teacher/       ✅ TeacherReportTaskPreview (префикс домена).
- ❌ import { UserRole } from '@/auth/types'  ✅ from '@/user/types'.
- ❌ самодельная обёртка ответа { success, data }  ✅ чистый DTO, зеркалящий Java-DTO.
- ❌ widgets/ внутри views/             ✅ все виджеты в ui/widgets/ модуля.
- ❌ функции в data/                    ✅ функции в utils/, в data/ только константы/объекты.
- ❌ import без расширения файла.
  ✅ import { View } from '@/teacher/ui/views/View/View.tsx' (с .tsx)
  ✅ import { useX } from '@/teacher/hooks/useX.ts' (с .ts)
- ❌ teacher/ui/widgets/TeacherStatCards/types/teacher-stat-cards.ts
  ✅ teacher/types/ui/teacher-stat-cards.ts (все типы только на уровне модуля)
- ❌ teacher/types/models/teacher-name.ts + teacher/types/models/teacher-id.ts
     + teacher/types/models/teacher-role.ts
  ✅ teacher/types/models/teacher.ts (все типы Teacher в одном файле)
- ❌ teacher/types/ui/teacher-home-view-props.ts + teacher/types/ui/teacher-home-view-state.ts
  ✅ teacher/types/ui/teacher-home-view.ts (все типы для TeacherHomeView в одном файле)
- ❌ Компонент в teacher/, потому что "пока используется только там" (хотя по смыслу универсален).
  ✅ BaseCard в shared/ui-kit/, даже если сейчас используется только в teacher/.
- ❌ Компонент в shared/, потому что "переиспользуется в двух модулях" (хотя имеет доменную логику).
  ✅ ReportCard в teacher/ui/widgets/, даже если используется и в student/.
- ❌ StatusBadge в teacher/ui/base/ (просто цветной бейдж без доменной логики).
  ✅ StatusBadge в shared/ui-kit/.
- ❌ TeacherStatusBadge в shared/ui-kit/ (имеет доменную специфику учителя).
  ✅ TeacherStatusBadge в teacher/ui/base/.
- ❌ `export { TeacherReport } from './teacher-report'` в barrel-файле.
  ✅ `export * from './teacher-report'` в barrel-файле.
- ❌ Создан файл `types/models/teacher-report.ts`, но не добавлен в `types/models/index.ts`.
  ✅ Каждый новый файл в папке СРАЗУ подключается к barrel через `export *`.
- ❌ В barrel-файле только часть файлов папки (неполный barrel).
  ✅ Barrel содержит `export *` для ВСЕХ .ts-файлов папки.
- ❌ teacher/utils/format-date.ts + teacher/utils/calc-total.ts + teacher/utils/map-status.ts
    ✅ teacher/utils/report-utils.ts (все связанные функции для работы с отчётами в одном файле)
- ❌ teacher/utils/format-report.ts (если есть другие функции для отчётов — объединить)
  ✅ teacher/utils/report-utils.ts (все функции по отчётам — в одном файле)
- - ❌ `useEffect` + `fetch` внутри `TeacherHomeView.tsx`.
    ✅ `useTeacherReports()` в `teacher/hooks/`, вызывается в `TeacherStatCards` (виджет).
- ❌ `TeacherStatCards` принимает 12 пропсов (`title`, `count`, `color`, `onClick`, ...).
  ✅ Группировка: `config: { title, color }` + `data: { count }` + `onAction`.
- ❌ `useTeacherData` делает и fetch отчётов, и fetch профиля, и валидацию.
  ✅ `useTeacherReports` + `useTeacherProfile`, валидация → `utils/`.
- ❌ `TeacherAssignmentItem` (base) сам вызывает `useTeacherReports`.
  ✅ `TeacherAssignmentItem` получает данные через пропсы; хук вызывает `TeacherStatCards` (widget).
- ❌ View импортирует `TeacherReportsService` напрямую.
  ✅ View импортирует только хуки из `hooks/` или просто рендерит виджеты.
- ❌ Один и тот же JSX-фрагмент скопирован в 3 компонента.
  ✅ Вынесен в `ui/base/` или `ui/widgets/` с параметризацией через пропсы.
- ❌ Подпись статуса `'ACTIVE': 'Активен'` объявлена в каждом компоненте.
  ✅ Один `Record<TeacherReportStatus, string>` в `teacher/utils/report-utils.ts`.
## 11. ТЕСТЫ (Vitest, чикагская школа)

### 11.1. Расположение и имена
- Тесты живут в `src/__tests__/`, внутри НЕЁ ЗЕРКАЛИТСЯ структура `src/` (папки единственного числа, как в src):
  `src/task/utils/validateTaskForm.ts` → `src/__tests__/task/utils/validateTaskForm.test.ts`.
- Файл теста = имя тестируемого файла + `.test.ts` (БЕЗ дубля «Test» в имени, не .spec.ts).
- Только .ts-тесты чистых функций; тесты НЕ кладут рядом с исходником и не создают папку tests/ внутри модуля.

### 11.2. Школа (чикагская): без моков, сравнение состояния
- Тестируем ТОЛЬКО чистые функции: utils/, валидаторы, сборщики payload, parse*-функции.
  Сеть, хуки и компоненты тестами не покрываются (если понадобится — отдельное решение: renderHook /
  @testing-library + подмена сети; это отдельный шаг, не делать молча).
- Тест = вход → ожидаемый результат, сравнение через `toStrictEqual` (ловит и лишние, и потерянные поля).
- Моков нет (никаких vi.mock для того, что проверяем): зависимость появляется через аргументы/данные.
- describe — ИМЯ тестируемой функции; it — короткое описание на английском («what it returns/does»).
- На каждую функцию минимум: основной сценарий, граничные случаи (пусто/битые данные/границы диапазонов),
  и сценарий «остальные поля не изменились» — через `{ ...fakeSchema, override }` vs `{ ...fakeSchema, expected }`.
- Тестам нужны DOM-функции (например, parseRichText через DOMParser) — первой строкой файла
  комментарий `// @vitest-environment jsdom`. По умолчанию окружение node.

### 11.3. Общие фикстуры: `src/__tests__/fakeData/`
- Папка `fakeData/` с файлами по доменам (task.ts, speaking.ts, …) + barrel `index.ts`
  (правила barrel — раздел 5.1). Импорт: `import { fakeTaskFormState } from '@/__tests__/fakeData'`.
- Фейк — ПОЛНЫЙ объект (все поля типа заполнены осмысленными значениями), НЕ пустышка:
  тесты с `{ ...fakeSchema, override }` должны ловить потерю/затирание соседних полей.
- В fakeData/ только данные (константы/фабрики без логики — как data/, раздел 6).

### 11.4. Запуск и конфиг
- `npm run test` — один проход vitest (CI-режим); `npm run test -- --watch` — watch.
- Конфиг тестов — ОТДЕЛЬНЫЙ `vitest.config.ts` в корне frontend (алиас `@` + секция `test`).
  Секцию `test` в `vite.config.ts` НЕ заводить: версии vite у проекта и vitest различаются,
  из-за этого ломаются типы `npm run build`.
- Новый файл в `__tests__/` barrel'а НЕ требует (папка __tests__/ — не .ts-группа, а зеркало).
- Тестам нужны DOM-функции (например, parseRichText через DOMParser) — первой строкой файла
  комментарий `// @vitest-environment jsdom`. По умолчанию окружение node (см. 11.2).

### 11.5. Пример
```typescript
import { getOrderFieldsForDuplication } from "@/customFields/utils";
import { fakeCustomFieldSchema } from "@/__tests__/fakeData";

describe('getOrderFieldsForDuplication', () => {
  it('returns fields with id undefined and empty values array', () => {
    const fields = [{ id: '1', values: [1, 2, 3] }];
    const result = getOrderFieldsForDuplication(fields);
    expect(result).toStrictEqual([{ id: undefined, values: [] }]);
  });

  it('replaces only id and values without modifying other field properties', () => {
    const fields = [{ ...fakeCustomFieldSchema, id: '1', values: [1, 2, 3] }];
    const result = getOrderFieldsForDuplication(fields);
    expect(result).toStrictEqual([{ ...fakeCustomFieldSchema, id: undefined, values: [] }]);
  });

  it('handles empty input array', () => {
    const result = getOrderFieldsForDuplication([]);
    expect(result).toStrictEqual([]);
  });
});
```

### 11.6. АНТИПАТТЕРНЫ тестов (так НЕ делать)
- ❌ `src/task/utils/validateTaskForm.spec.ts`     ✅ `src/__tests__/task/utils/validateTaskForm.test.ts`
- ❌ `someUtilTest.test.ts` (двойной Test)          ✅ `someUtil.test.ts`
- ❌ `__tests__/tasks/…` (мн. число, не как в src)  ✅ `__tests__/task/…`
- ❌ vi.mock сети/модулей ради проверки функции     ✅ чистая функция: аргументы → toStrictEqual
- ❌ пустышки-объекты с 1 полем                     ✅ полная схема из fakeData/ с {...fake, override}
- ❌ it на русском / describe 'проверка функции'    ✅ describe '<имя функции>', it на английском
