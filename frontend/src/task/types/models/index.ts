// Типы модуля «Банк заданий» — зеркалят DTO бэкенда
// (com.aitutor.backend.dto.task / topic / tasktype).

import type { CefrLevel } from '@/shared/data';
import type { DatePreset } from '@/task/utils';

export * from './recording';

// Зеркалит com.aitutor.backend.enums.WorkStatus.
// Общий тип статуса назначения задания (student_work.status) для модулей task/student/teacher.
export type TaskAssignmentStatus =
    | 'ASSIGNED'
    | 'IN_PROGRESS'
    | 'COMPLETED'
    | 'CANCELLED'
    | 'EXPIRED'
    | 'PENDING_REVIEW' // Ожидает проверки учителем
    | 'NEEDS_REVISION'; // Требует доработки (возвращено ученику)

/** Зеркалит com.aitutor.backend.enums.ExecutionVariant — вариант выполнения назначения
 * (student_work.execution_variant). Задаётся при назначении, после не меняется. */
export enum ExecutionVariant {
    TRAINING = 'TRAINING',
    TEST = 'TEST',
}

/** com.aitutor.backend.enums.TaskMechanic — механика задания (на уровне Task, а не TaskItem).
 * Механики ручной проверки (READING_ALOUD/PERSONAL_LETTER/ESSAY/SPEAKING_*) — только через
 * экзамен-механики, в прямом дропдауне их нет (как и у MATCHING). */
export type TaskMechanic =
    | 'WORD_FORMATION'
    | 'GAP_FILL'
    | 'TFNS'
    | 'MATCHING'
    | 'SPEAKING_QUESTIONS'
    | 'SPEAKING_INTERVIEW'
    | 'SPEAKING_MONOLOGUE'
    | 'READING_ALOUD'
    | 'PERSONAL_LETTER'
    | 'ESSAY';

/**
 * Формат материала задания (tasks.context.type).
 * TEXT — чтение/грамматика (tasks.context.text), AUDIO — аудирование (tasks.context.audioUrl:
 * внешняя ссылка или файл, загруженный на сервер, /audio/files/{publicId}),
 * SPEAKING — материал задания ручной проверки (description: rich-текст монолога или обычный
 * текст чтения вслух/письма; imageUrls — картинки монолога ЕГЭ),
 * ESSAY — эссе (tableDescription/chartDescription + imageUrls [таблица, график]).
 */
export type MaterialFormat = 'TEXT' | 'AUDIO' | 'SPEAKING' | 'ESSAY';

/** GET /api/topics -> TopicResponse. */
export interface Topic {
    id: number;
    name: string;
}

/** GET /api/task-types -> TaskTypeResponse. */
export interface GrammarType {
    id: number;
    name: string;
    description: string | null;
    isActive: boolean;
}

/** Spring Page<T> — ответ GET /api/tasks с пагинацией. */
export interface PageDto<T> {
    content: T[];
    totalElements: number;
    totalPages: number;
    number: number; // текущая страница (0-based)
    size: number;
}

/** Параметры GET /api/tasks. topicId — фильтр на фронте (на бэке эндпоинта нет). */
export interface TasksQueryParams {
    search?: string;
    /** Имя query-параметра бэкенда GET /api/tasks. */
    taskTypeId?: number;
    /** Фильтр по механике задания (tasks.mechanic). */
    mechanic?: TaskMechanic;
    /** Уровни CEFR (enum CefrLevel) — серверный фильтр, мультиселект (строгое совпадение набора). */
    levels?: CefrLevel[];
    /** Тип экзамена (enum ExamType: OGE/EGE) — серверный фильтр. */
    examType?: ExamType;
    /**
     * Конкретная экзамен-механика (id exam_mechanics) — серверный фильтр фильтра механики банка:
     * несколько экзамен-механик могут мапиться на один tasks.mechanic, и по нему они неотличимы.
     */
    examMechanicId?: number;
    includeMixed?: boolean;
    /** Источник задания (миграция 044): код фиксированного или «CUSTOM» (свой вариант). Серверный фильтр. */
    source?: string;
    /**
     * Фильтр по курсам (мультиселект банка заданий): GET /api/tasks?courseIds=1&courseIds=2 —
     * задания, входящие хотя бы в один выбранный курс. Серверный фильтр.
     */
    courseIds?: number[];
    /**
     * Фильтр «ещё не выполнялось учеником»: GET /api/tasks?excludePerformedByStudentId=… —
     * скрываются задания, назначенные ученику (ASSIGNED / IN_PROGRESS) или выполненные им (COMPLETED).
     * Серверный фильтр; ученик должен быть своим, чужой даёт 403.
     */
    excludePerformedByStudentId?: number;
    page?: number;
    size?: number;
}

/** com.aitutor.backend.enums.ExamType — тип экзамена (закрытый enum: NONE/ОГЭ/ЕГЭ).
 * NONE — обычное задание (не привязано к экзамен-механике). */
export type ExamType = 'NONE' | 'OGE' | 'EGE';

/** Варианты экзамена (enum ExamType) с подписями для UI. Только реальные экзамены:
 * «обычное задание» на форме — это пустое значение + очистка (крестик), без опции NONE. */
export const EXAM_TYPE_OPTIONS: Array<{ value: ExamType; label: string }> = [
    { value: 'OGE', label: 'ОГЭ' },
    { value: 'EGE', label: 'ЕГЭ' },
];

/** Зеркалит com.aitutor.backend.enums.TaskSource — фиксированные источники задания (миграция 044).
 * Код хранится в tasks.source; «свой вариант» — свободный текст имени в той же колонке,
 * его к этому enum не относим. Канонические ссылки фиксированных источников — TASK_SOURCE_LINKS. */
export enum TaskSource {
    FIPI = 'FIPI',
    RESHU_EGE = 'RESHU_EGE',
    OUR_SITE = 'OUR_SITE',
}

/** Псевдо-значение селекта «Источник»: «свой вариант» (tasks.source хранит свободный текст имени). */
export const TASK_SOURCE_CUSTOM = 'CUSTOM' as const;

/** Значение селекта «Источник» формы задания: фиксированный источник или «свой вариант». */
export type TaskSourceSelectValue = TaskSource | typeof TASK_SOURCE_CUSTOM;

/** Варианты селекта «Источник» (форма задания и фильтр банка) — без «Все»: пустое значение чистит селект. */
export const TASK_SOURCE_OPTIONS: Array<{ value: TaskSourceSelectValue; label: string }> = [
    { value: TaskSource.FIPI, label: 'ФИПИ' },
    { value: TaskSource.RESHU_EGE, label: 'Решу ЕГЭ' },
    { value: TaskSource.OUR_SITE, label: 'Ai Tutor' },
    { value: TASK_SOURCE_CUSTOM, label: 'Свой вариант' },
];

/** Подпись источника по сохранённому значению tasks.source: код фиксированного -> label,
 * свободный текст -> как есть. Неизвестный код (на всякий случай) показываем как есть. */
export function taskSourceLabel(source: string | null | undefined): string {
    if (!source) return '';
    const option = TASK_SOURCE_OPTIONS.find((o) => o.value === source);
    return option?.label ?? source;
}

/** Layout экзамен-формата (exam_mechanics.format_rules.layout).
 * speaking_questions / speaking_interview / speaking_monologue / manual_text / essay —
 * механики ручной проверки. */
export type ExamFormatLayout =
    | 'matching'
    | 'per_item'
    | 'speaking_questions'
    | 'speaking_interview'
    | 'speaking_monologue'
    | 'manual_text'
    | 'essay';

/**
 * Правила ответа экзамен-формата (format_rules.answer). Параметры — по layout:
 * matching -> { type:'enum', range:[начало, конец], pairs, letterOnce, example } —
 * метки говорящих (A–F), число пар ключа и уникальность букв (специфика EGE);
 * per_item -> { type:'text' } или { type:'enum', values }.
 */
export interface ExamFormatAnswerRules {
    /** text — открытый ответ; enum — из values; none — эталона нет (устная часть). */
    type?: 'text' | 'enum' | 'none';
    /** Диапазон меток вариантов [начало, конец] (например ["A","F"]). */
    range?: [string, string];
    /** Сколько пар в ключе ответа (например 6 при 7 утверждениях — одно лишнее). */
    pairs?: number;
    /** Буквы вариантов без повторов (специфика EGE — каждый говорящий ровно один раз). */
    letterOnce?: boolean;
    values?: Array<number | string>;
    example?: string;
}

/** Параметры экзамен-формата (exam_mechanics.format_rules, JSON). */
export interface ExamFormatRules {
    layout: ExamFormatLayout;
    items?: { count?: number };
    answer?: ExamFormatAnswerRules;
    /** speaking_interview: требуется ли аудио в tasks.context (по умолчанию true). */
    audio?: { required?: boolean };
    /** speaking_monologue: картинки tasks.context.imageUrls (required=false по умолчанию, count — ровно столько). */
    images?: { required?: boolean; count?: number };
}

/**
 * GET /tasks/exam-mechanics/active -> ExamMechanicDropdownItem.
 * Только ACTIVE-механики выбранного examType (год — последний доступный).
 * formatRules/scoring — JSON-строки (парсятся на фронте).
 */
export interface ExamMechanicDropdownItem {
    id: number;
    /** Стабильный ключ механики (LISTENING/READING в имени — секция формата). */
    mechanicKey: string;
    name: string;
    examTaskNumber: string;
    formatVersion: number;
    mechanic: TaskMechanic;
    formatRules: string;
    scoring: string;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    criteria?: string | null;
}

/** GET /api/tasks -> TaskSummaryResponse (лёгкая карточка банка, без контента). */
export interface TaskSummary {
    id: number;
    publicId: string;
    /** Необязательное на бэке (миграция 017) — без названия показываем заглушку «Без названия». */
    name: string | null;
    previewText: string | null;
    isMixed: boolean;
    /** Уровни CEFR задания (пусто = не указаны, старые данные до заполнения). */
    levels?: CefrLevel[] | null;
    /** Тип экзамена (NONE/OGE/EGE); null = не указан (трактуется как NONE). */
    examType?: ExamType | null;
    /** Экзамен-механика и снимок номера задания (для экзамен-заданий). */
    examMechanicId?: number | null;
    examTaskNumber?: string | null;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    examMechanicName?: string | null;
    /** Признак primary-задания (обычное создание — всегда true). */
    isPrimary?: boolean;
    parentTaskId?: number | null;
    topics: Topic[];
    /** JSON-поле бэкенда TaskSummaryResponse.taskTypes (фронтенд-именование — grammarTypes). */
    taskTypes: GrammarType[];
    itemCount: number;
    createdAt: string;
    /** Механика задания (на уровне Task). */
    mechanic: TaskMechanic;
    /** Автор задания — действия (удаление) доступны только владельцу. */
    createdById?: number | null;
    /** Курсы, в которые добавлено задание (чипы в карточке). */
    courseIds?: number[];
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    source?: string | null;
    /** Ссылка на источник: только у «своего» варианта (у фиксированных — TASK_SOURCE_LINKS). */
    sourceUrl?: string | null;
}

/** task_types — на бэке это сущность, а не enum. Механики пунктов (ItemType) фиксированы. */

/**
 * tasks.context — JSON-материал задания (см. backend README «Формат контента заданий»):
 * TEXT — text (чтение/грамматика) или headings (заголовки для matching-чтения);
 * AUDIO — audioUrl (или url у старых данных) + transcript (расшифровка записи);
 * SPEAKING — description (rich-текст описания задания монолога) + imageUrls (картинки).
 */
export interface TaskContextDto {
    type: MaterialFormat;
    title?: string;
    text?: string;
    /** Аудио у старых данных; для новых — audioUrl. */
    url?: string;
    /** URL аудио (tasks.context.audioUrl) — аудирование (matching). */
    audioUrl?: string;
    /**
     * Расшифровка записи (tasks.context.transcript) — хранится для дочерних заданий рефлексии.
     * Новые данные — HTML (rich-text редактор), старые — чистый текст с \n.
     */
    transcript?: string;
    /** Заголовки (tasks.context.headings) — материал matching-чтения (варианты сопоставления 1–N). */
    headings?: string[];
    /** Банк слов (tasks.context.wordBank) — материал gap fill: общий список слов упражнения. */
    wordBank?: string[];
    /** Описание задания (rich-текст, tasks.context.description) — материал монолога. */
    description?: string;
    /** Картинки задания (tasks.context.imageUrls) — материал монолога ЕГЭ: /image/files/{publicId}. */
    imageUrls?: string[];
    /** Описание варианта «Таблица» (tasks.context.tableDescription) — материал эссе. */
    tableDescription?: string;
    /** Описание варианта «График» (tasks.context.chartDescription) — материал эссе. */
    chartDescription?: string;
}

/** task_items.data для WORD_FORMATION: base + explanation. */
export interface WordFormationContentDto {
    base?: string;
    explanation?: string;
}

/** task_items.data для GAP_FILL: options + explanation. */
export interface GapFillContentDto {
    options?: string[];
    explanation?: string;
}

/** task_items.data для TFNS: только explanation. */
export interface TfnsContentDto {
    explanation?: string;
}

/** task_items.data для MATCHING: текст утверждения + эталон (буква варианта) + пояснение. */
export interface MatchingDataDto {
    text: string;
    correctAnswer: string;
    explanation?: string;
}

/** POST /api/tasks -> TaskItemRequest. data — JSON-строка по схеме TaskMechanic. */
export interface TaskItemRequestDto {
    prompt?: string | null;
    correctAnswer?: string | null;
    data?: string | null;
}

/** POST /api/tasks -> TaskCreateRequest. */
export interface TaskCreateRequestDto {
    /** Необязательное: бэк допускает null (миграция 017-tasks-name-nullable). */
    name: string | null;
    /** Необязательная инструкция для ученика (миграция 018), есть у любого типа заданий. */
    instruction?: string | null;
    context?: string | null;
    /** Уровни CEFR (enum CefrLevel): минимум один — как на бэке (@NotEmpty). */
    levels: CefrLevel[];
    /** Механика задания (TaskMechanic). */
    mechanic: TaskMechanic;
    /** Тип экзамена (enum ExamType: NONE/OGE/EGE); null = NONE. */
    examType?: ExamType | null;
    /** Экзамен-механика (ACTIVE, совпадает по examType); null = обычное задание. */
    examMechanicId?: number | null;
    /** Признак primary-задания; null → true на бэке. */
    isPrimary?: boolean | null;
    /** Родитель для дочернего задания (isPrimary=false); в обычном создании не задаётся. */
    parentTaskId?: number | null;
    items: TaskItemRequestDto[];
    topicIds?: number[];
    /** Имя поля бэкенда TaskCreateRequest — не переименовывается. */
    taskTypeIds: number[];
    /** Курсы, в которые нужно добавить задание при создании. */
    courseIds?: number[];
    /** Источник задания: код фиксированного (enum TaskSource) или имя «своего» варианта; null = OUR_SITE. */
    source?: string | null;
    /** Ссылка на источник: обязательна только у «своего» варианта (валидация на бэке). */
    sourceUrl?: string | null;
}

/** PUT /api/tasks/{id} -> TaskUpdateRequest (com.aitutor.backend.dto.task.TaskUpdateRequest). */
export interface TaskUpdateRequestDto {
    name: string | null;
    instruction?: string | null;
    context?: string | null;
    /** Полный список пунктов: отсутствующие в запросе удаляются на бэке (orphanRemoval). */
    items: TaskItemRequestDto[];
    levels: CefrLevel[];
    /** Механика задания (TaskMechanic). */
    mechanic: TaskMechanic;
    examType?: ExamType | null;
    examMechanicId?: number | null;
    isPrimary?: boolean | null;
    parentTaskId?: number | null;
    topicIds?: number[];
    taskTypeIds: number[];
    /** Актуальный список курсов задания — полная синхронизация при обновлении. */
    courseIds?: number[];
    /** Источник задания: код фиксированного (enum TaskSource) или имя «своего» варианта; null = OUR_SITE. */
    source?: string | null;
    /** Ссылка на источник: обязательна только у «своего» варианта (валидация на бэке). */
    sourceUrl?: string | null;
}

/** GET /api/tasks/by-public-id/{publicId}/usage -> TaskUsageResponse (факт использования задания учениками). */
export interface TaskUsageDto {
    /** Есть незавершённые назначения (ASSIGNED / IN_PROGRESS / PENDING_REVIEW / NEEDS_REVISION). */
    hasActiveAssignments: boolean;
    /** Есть сдачи (COMPLETED), в том числе по ранее удалённым назначениям. */
    hasSubmissions: boolean;
}

/** GET /api/tasks/{id}/assignments -> ученик с активным назначением (ASSIGNED / IN_PROGRESS). */
export interface TaskAssignmentDto {
    studentId: number;
    studentName: string;
    lastName?: string | null;
}

/** POST/PUT /api/topics -> TopicRequest. */
export interface RefNameRequestDto {
    name: string;
}

/** POST/PUT /api/task-types -> TaskTypeRequest (description до 1000 символов). */
export interface GrammarTypeRequestDto {
    name: string;
    description?: string | null;
}

/** GET/POST /api/tasks/{id} -> TaskResponse (полная карточка; на фронте — ответ создания). */
export interface TaskResponseDto {
    id: number;
    publicId: string;
    name: string;
    previewText: string | null;
    /** Инструкция для ученика; null = не заполнена (поле необязательное). */
    instruction: string | null;
    context: string | null;
    isMixed: boolean;
    /** Уровни CEFR задания (пусто = не заполнены). */
    levels?: CefrLevel[] | null;
    /** Тип экзамена (NONE/OGE/EGE); null = не заполнен (трактуется как NONE). */
    examType?: ExamType | null;
    /** Экзамен-механика и снимок номера задания (для экзамен-заданий). */
    examMechanicId?: number | null;
    examTaskNumber?: string | null;
    /** Имя экзамен-механики из каталога (exam_mechanics.name, как в дропдауне); null для обычных заданий. */
    examMechanicName?: string | null;
    /** Критерии оценки механики (HTML из rich-редактора); null — механика без критериев. */
    examMechanicCriteria?: string | null;
    /** Признак primary-задания. */
    isPrimary?: boolean;
    parentTaskId?: number | null;
    topics: Topic[];
    /** JSON-поле бэкенда TaskResponse.taskTypes. */
    taskTypes: GrammarType[];
    items: TaskItemResponseDto[];
    /** Механика задания (на уровне Task). */
    mechanic: TaskMechanic;
    createdAt: string;
    /** Автор задания — фронт скрывает действия (редактирование) для чужих заданий (админ может любое). */
    createdById?: number | null;
    /** Курсы, в которые добавлено задание. */
    courseIds?: number[];
    /** Источник задания (миграция 044): код фиксированного или имя «своего» варианта. */
    source?: string | null;
    /** Ссылка на источник: только у «своего» варианта (у фиксированных — TASK_SOURCE_LINKS). */
    sourceUrl?: string | null;
}

/** TaskItemResponse из состава TaskResponse. */
export interface TaskItemResponseDto {
    id: number;
    prompt: string | null;
    correctAnswer: string | null;
    /** JSON-специфика пункта (task_items.data). */
    data: string | null;
    position: number;
}

/** Параметры фильтрации для API. */
export interface TaskApiFilters {
    page: number;
    size: number;
    sortBy?: 'deadline' | 'status' | 'createdAt';
    sortDirection?: 'asc' | 'desc';
    status?: TaskAssignmentStatus;
    deadlineFrom?: string | null;
    deadlineTo?: string | null;
    deadlineExcludeFrom?: string | null;
    createdAtFrom?: string | null;
    completedAtFrom?: string | null;
    completedAtTo?: string | null;
    datePreset?: DatePreset;
}