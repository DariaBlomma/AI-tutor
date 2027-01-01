import type {
    ExamFormatRules,
    ExamMechanicDropdownItem,
    ExamType,
    TaskMechanic,
    TaskSourceSelectValue,
} from '@/task/types/models';
import type { CefrLevel } from '@/shared/data';

/** Режим подсказок gap fill: банк слов отдельным списком или подсказка в скобках в тексте. */
export type GapFillHintsMode = 'word_bank' | 'hints_in_text';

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
    /**
     * Источник задания (tasks.source): фиксированный вариант (enum TaskSource) или
     * «свой вариант» (TASK_SOURCE_CUSTOM). По умолчанию — «Наш сайт» (дефолт бэка).
     */
    source: TaskSourceSelectValue;
    /** Имя «своего» источника (tasks.source при TASK_SOURCE_CUSTOM); у фиксированных пусто. */
    sourceName: string;
    /** Ссылка источника (tasks.source_url): обязательна только у «своего» варианта. */
    sourceUrl: string;
    materialTitle: string;
    /**
     * Rich-текст материала (tasks.context.text) — HTML из rich-text редактора (BaseRichTextEditor);
     * у старых данных — чистый текст с \n, он превращается в HTML на лету при показе и правке.
     */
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
    /**
     * Описание задания устного монолога (tasks.context.description) — HTML из rich-text
     * редактора (BaseRichTextEditor), обязательное поле монолога.
     */
    monologueDescription: string;
    /**
     * Картинки устного монолога (tasks.context.imageUrls) — канонические URL загруженных на
     * сервер файлов (/image/files/{publicId}); у ЕГЭ ровно 2, у ОГЭ картинки не запрашиваются.
     */
    monologueImageUrls: string[];
    /**
     * Текст задания чтения вслух и личного письма (tasks.context.description) — HTML из
     * rich-text редактора (BaseRichTextEditor), обязательное поле.
     */
    manualText: string;
    /** Эссе: rich-описание варианта «Таблица» (tasks.context.tableDescription). */
    essayTableDescription: string;
    /** Эссе: rich-описание варианта «График» (tasks.context.chartDescription). */
    essayChartDescription: string;
    /**
     * Эссе: картинки (tasks.context.imageUrls) — [таблица, график], канонические URL
     * загруженных на сервер файлов (/image/files/{publicId}).
     */
    essayImageUrls: string[];
    /**
     * Gap fill (только обычные задания): режим подсказок — «банк слов» (отдельный список,
     * tasks.context.wordBank) или «слово в скобках» (подсказка в тексте предложения).
     */
    gapFillMode: GapFillHintsMode;
    /** Gap fill: предложения с пропуском ___ — по одному на строку (становятся пунктами prompt). */
    gapFillSentences: string;
    /** Gap fill: ответы — по одному на строку, строки 1:1 к предложениям (correctAnswer пунктов). */
    gapFillAnswers: string;
    /** Gap fill: банк слов через запятую (tasks.context.wordBank); только в режиме word_bank. */
    gapFillWordBank: string;
    /** Gap fill: пояснения — по одному на строку, 1:1 к предложениям (data.explanation); необязательно. */
    gapFillExplanations: string;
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
    /** Ошибка описания задания устного монолога (обязательное rich-текст поле). */
    monologueDescription?: string;
    /** Ошибка картинок устного монолога (недостаёт / лишние / файл не загружен). */
    monologueImages?: string;
    /** Ошибка текста задания чтения вслух / личного письма (обязательное поле). */
    manualText?: string;
    /** Ошибка описаний вариантов эссе (таблица/график, обязательные поля). */
    essayDescriptions?: string;
    /** Ошибка картинок эссе (ровно 2: таблица и график). */
    essayImages?: string;
    /** Ошибка ответа одной строкой пар «1A 2B …» (matching). */
    answers?: string;
    /** Ошибка списка предложений gap fill (по одному на строку, пропуск «___» обязателен). */
    gapFillSentences?: string;
    /** Ошибка списка ответов gap fill (строки 1:1 к предложениям). */
    gapFillAnswers?: string;
    /** Ошибка банка слов gap fill (через запятую, только в режиме word_bank). */
    gapFillWordBank?: string;
    /** Ошибка списка пояснений gap fill (строки 1:1 к предложениям, необязательное поле). */
    gapFillExplanations?: string;
    /** Ошибка имени «своего» источника задания (обязательное при TASK_SOURCE_CUSTOM). */
    source?: string;
    /** Ошибка ссылки источника: обязательна у «своего» варианта, http(s)://. */
    sourceUrl?: string;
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
