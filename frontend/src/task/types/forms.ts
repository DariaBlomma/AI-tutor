import type {
    CefrLevel,
    ExamFormatRules,
    ExamMechanicDropdownItem,
    ExamType,
    TaskMechanic,
} from '@/task/types/models';

/** Локальное состояние одного пункта в конструкторе (до сборки payload). */
export interface TaskItemDraft {
    id: number;
    /** Предложение с пропуском ___ (WORD_FORMATION/GAP_FILL) или утверждение (TFNS). */
    prompt: string;
    /** Ответ/эталон (WORD_FORMATION/GAP_FILL — вписываемое слово; TFNS — TRUE/FALSE/NOT STATED). */
    answer: string;
    /** WORD_FORMATION: слово-база (data.base). В prompt не дублируется — раннер сам
     *  отобразит его в скобках после пропуска. */
    base: string;
    /** GAP_FILL: необязательные опции-подсказки через запятую (data.options). */
    options: string;
    /** Пояснение ко всем типам. */
    explanation: string;
}

/** Состояние формы задания (TaskForm): пустое при создании либо собранное из карточки при редактировании. */
export interface CreateTaskFormState {
    name: string;
    /** Необязательная инструкция для ученика (tasks.instruction). */
    instruction: string;
    topicIds: number[];
    grammarTypeIds: number[];
    /** Механика задания. Для экзамена — mechanic выбранной экзамен-механики. */
    mechanic: TaskMechanic;
    /** Уровни CEFR (enum CefrLevel), минимум один — серверный фильтр банка заданий. */
    levels: CefrLevel[];
    /** Тип экзамена (enum ExamType: NONE/OGE/EGE). NONE — обычное задание. */
    examType: ExamType;
    /** Экзамен-механика (ACTIVE, совпадает по examType); null для обычного задания. */
    examMechanicId: number | null;
    /** Признак primary-задания: обычное создание — всегда true. */
    isPrimary: boolean;
    /** Родитель дочернего задания; в обычном создании null. */
    parentTaskId: number | null;
    materialTitle: string;
    materialText: string;
    /**
     * Аудио (tasks.context.audioUrl) — для аудирования (matching): либо внешняя ссылка,
     * либо канонический URL файла, загруженного на сервер (/audio/files/{publicId}).
     */
    audioUrl: string;
    /**
     * Расшифровка записи (tasks.context.transcript) — обязательна для аудирования, править её можно
     * всегда (блокировка назначенного задания её не касается).
     * HTML из rich-text редактора; у старых данных — чистый текст с \n, он превращается в HTML
     * только если расшифровку правили — лишний раз данные не перезаписываем.
     */
    transcript: string;
    /** Утверждения matching-аудирования — по одному на строку (становятся пунктами data.text). */
    matchingStatements: string;
    /** Ответы matching-аудирования одной строкой пар «цифра+буква» (например 1A 2B 3C). */
    matchingAnswers: string;
    /** Вопросы устного «Диалог-расспроса» — по одному на строку (становятся пунктами prompt). */
    speakingQuestions: string;
    items: TaskItemDraft[];
    /** Курсы, в которые добавляется задание. */
    courseIds: number[];
}

/**
 * Контекст выбранной экзамен-механики для валидации и сборки payload.
 * Резолвится в форме (TaskForm) по examMechanicId из drop-down; null — обычное задание.
 */
export interface TaskExamContext {
    mechanic: ExamMechanicDropdownItem | null;
    rules: ExamFormatRules | null;
}

/** Ошибки локальной валидации формы задания (validateTaskForm): поле -> текст ошибки. */
export interface TaskFormErrors {
    name?: string;
    instruction?: string;
    /** Минимум один уровень CEFR (обязательное поле с миграции 021), максимум 2. */
    levels?: string;
    text?: string;
    /** Ошибка количества пунктов per_item-формата (фиксированный состав). */
    itemsCount?: string;
    /** Не выбрана экзамен-механика при examType != NONE. */
    examMechanic?: string;
    /** Ошибка аудио (аудирование): не задано, не воспроизводится. */
    audio?: string;
    /** Ошибка расшифровки записи (аудирование matching, обязательна). */
    transcript?: string;
    /** Ошибка списка утверждений (matching: по одному утверждению на строку). */
    statements?: string;
    /** Ошибка списка вопросов устного «Диалог-расспроса» (по одному вопросу на строку). */
    questions?: string;
    /** Ошибка ответа одной строкой пар «1A 2B …» (matching). */
    answers?: string;
    /** id пункта -> текст ошибки (подсветка карточки). */
    items: Record<number, string>;
}

/** Результат useCreateTask: отправка POST /api/tasks. */
export interface UseTaskSubmitResult {
    submit: (form: CreateTaskFormState, exam: TaskExamContext) => Promise<boolean>;
    isSubmitting: boolean;
    /** Сообщение об ошибке (локальная валидация или ответ бэка). */
    error: string | null;
}

/** Результат useUpdateTask: submit принимает id задания (PUT /api/tasks/{id}). */
export interface UseTaskUpdateSubmitResult {
    submit: (id: number, form: CreateTaskFormState, exam: TaskExamContext) => Promise<boolean>;
    isSubmitting: boolean;
    error: string | null;
}
