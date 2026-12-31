import type {
    CreateTaskFormState,
    GapFillContentDto,
    TaskContextDto,
    TaskCreateRequestDto,
    TaskExamContext,
    TaskItemDraft,
    TaskItemRequestDto,
    TaskMechanic,
    TfnsContentDto,
    WordFormationContentDto,
} from '@/task/types';
import { TASK_SOURCE_CUSTOM } from '@/task/types';
import { buildAudioContext, buildEssayContext, buildManualTextContext, buildMonologueContext, parseMatchingStatements } from './examFormat.ts';
import { parseGapFillLines, parseWordBank } from './gap-fill-utils.ts';
import { isTextRequiredMechanic } from './task-constraints.ts';

const blank = (value: string): boolean => value.trim().length === 0;
const orNull = (value: string): string | null => (blank(value) ? null : value.trim());

// data отправляется только если хотя бы одно поле заполнено —
// пустой объект бэк отвергает (неизвестных полей нет, но base обязателен).
function buildItemData(mechanic: TaskMechanic, item: TaskItemDraft): string | null {
    let data: Record<string, unknown> | WordFormationContentDto | GapFillContentDto | TfnsContentDto | null = null;

    switch (mechanic) {
        case 'WORD_FORMATION': {
            const dto: WordFormationContentDto = {};
            if (!blank(item.base)) dto.base = item.base.trim();
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            data = dto;
            break;
        }
        case 'GAP_FILL': {
            const dto: GapFillContentDto = {};
            const options = item.options
                .split(',')
                .map((option) => option.trim())
                .filter(Boolean);
            if (options.length) dto.options = options;
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            data = dto;
            break;
        }
        case 'TFNS': {
            const dto: TfnsContentDto = {};
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            data = dto;
            break;
        }
        default:
            break;
    }

    const hasValue = data !== null && Object.values(data as Record<string, unknown>).some((v) => v !== undefined);
    return hasValue ? JSON.stringify(data) : null;
}

function buildItemRequest(mechanic: TaskMechanic, item: TaskItemDraft): TaskItemRequestDto {
    return {
        prompt: orNull(item.prompt),
        // TFNS: канонический вид TRUE / FALSE / NOT STATED (валидатор бэка приводит к upper).
        correctAnswer: mechanic === 'TFNS' ? (item.answer.toUpperCase() || null) : orNull(item.answer),
        data: buildItemData(mechanic, item),
    };
}

/**
 * Сборка gap fill из textarea-полей формы: предложения («1. I ___ to school (go)» — по одному
 * на строку), ответы и пояснения — нумерованными списками 1:1 к предложениям. Каждая строка
 * становится пунктом { prompt, correctAnswer, data {explanation} }; подсказка в скобках
 * остаётся частью prompt. Банк слов (режим word_bank) уходит в tasks.context.wordBank.
 */
function buildGapFillItems(
    form: CreateTaskFormState,
): { items: TaskItemRequestDto[]; context: string | null } {
    const sentences = parseGapFillLines(form.gapFillSentences);
    const answers = parseGapFillLines(form.gapFillAnswers);
    const explanations = parseGapFillLines(form.gapFillExplanations);

    const items = sentences.map((prompt, index) => ({
        prompt,
        correctAnswer: answers[index] ?? null,
        data: explanations[index] ? JSON.stringify({ explanation: explanations[index] }) : null,
    }));

    const wordBank = form.gapFillMode === 'word_bank' ? parseWordBank(form.gapFillWordBank) : [];
    const context: TaskContextDto | null = wordBank.length ? { type: 'TEXT', wordBank } : null;

    return { items, context: context ? JSON.stringify(context) : null };
}

/**
 * Сборка matching-пунктов из полей формы: утверждения (textarea, по одному на строку)
 * + ключ ответа одной строкой пар «цифра+буква» (например 1A 2B 3C) — пара iX даёт
 * утверждению i эталон 'X' (data {text, correctAnswer}). «Лишние» утверждения (без пары)
 * хранятся без эталона (correctAnswer = null). Эталон в prompt/correctAnswer не дублируется (NULL).
 */
function buildMatchingItems(statementsText: string, answersText: string): TaskItemRequestDto[] {
    const statements = parseMatchingStatements(statementsText);
    const byPosition = new Map<number, string>();
    for (const token of answersText.trim().split(/\s+/).filter(Boolean)) {
        byPosition.set(Number(token.slice(0, -1)), token.slice(-1).toUpperCase());
    }
    return statements.map((text, index) => ({
        prompt: null,
        correctAnswer: null,
        data: JSON.stringify({ text, correctAnswer: byPosition.get(index + 1) ?? null }),
    }));
}

/**
 * Сборка TaskCreateRequest из состояния конструктора.
 * Текст-материал (context) сериализуется по механике:
 * - аудирование (matching) — context { type:AUDIO, audioUrl (ссылка или файл на сервере), transcript }
 *   + пункты-утверждения;
 * - устное «Интервью» (speaking_interview) — context { type:AUDIO, audioUrl, transcript }, пунктов нет;
 * - устный «Монолог» (speaking_monologue) — context { type:SPEAKING, description, imageUrls }, пунктов нет;
 * - чтение (per_item TFNS) — context { type:TEXT, text };
 * - обычный gap fill — пункты из textarea (предложения/ответы/пояснения), банк слов —
 *   context { type:TEXT, wordBank }; экзамен-GAP_FILL (per_item) остаётся на карточках;
 * - грамматика/словообразование — без материала; устный «Диалог-расспрос» — вопросы в пунктах
 *   (prompt без эталона), материала нет.
 * Для экзамен-заданий ответы пакуются в items по правилам формата.
 */
export function buildTaskPayload(form: CreateTaskFormState, exam: TaskExamContext): TaskCreateRequestDto {
    const mechanic = exam.mechanic;
    const rules = exam.rules;
    let context: string | null = null;
    let items: TaskItemRequestDto[];

    if (mechanic && rules && rules.layout === 'speaking_questions') {
        // Устная часть, «Задать вопросы»: вопросы из textarea (по одному на строку, нумерация
        // отбрасывается) — пункты только с prompt, без эталона и data, материала нет.
        items = parseMatchingStatements(form.speakingQuestions).map((prompt) => ({
            prompt,
            correctAnswer: null,
            data: null,
        }));
    } else if (mechanic && rules && rules.layout === 'speaking_interview') {
        // Устная часть, «Интервью»: аудио (ссылка или файл) + расшифровка записи.
        context = buildAudioContext(form.audioUrl, form.transcript);
        items = [];
    } else if (mechanic && rules && rules.layout === 'speaking_monologue') {
        // Устная часть, «Монолог»: rich-описание задания + картинки (у ЕГЭ ровно 2, у ОГЭ нет).
        context = buildMonologueContext(form.monologueDescription, form.monologueImageUrls);
        items = [];
    } else if (mechanic && rules && rules.layout === 'manual_text') {
        // Чтение вслух и личное письмо: текст задания — обычный textarea.
        context = buildManualTextContext(form.manualText);
        items = [];
    } else if (mechanic && rules && rules.layout === 'essay') {
        // Эссе: два варианта (таблица/график) — описания + картинки [таблица, график].
        context = buildEssayContext(form.essayTableDescription, form.essayChartDescription, form.essayImageUrls);
        items = [];
    } else if (mechanic && rules && rules.layout === 'matching') {
        context = buildAudioContext(form.audioUrl, form.transcript);
        items = buildMatchingItems(form.matchingStatements, form.matchingAnswers);
    } else if (!mechanic && form.mechanic === 'GAP_FILL') {
        // Обычный gap fill: пункты собираются из textarea (предложения/ответы/пояснения),
        // банк слов — в context.wordBank (необязателен).
        const gapFill = buildGapFillItems(form);
        items = gapFill.items;
        context = gapFill.context;
    } else {
        // per_item (экзамен) или обычное задание — по механике задания.
        if (isTextRequiredMechanic(form.mechanic)) {
            const dto: TaskContextDto = { type: 'TEXT', text: form.materialText.trim() };
            if (!blank(form.materialTitle)) dto.title = form.materialTitle.trim();
            context = JSON.stringify(dto);
        }
        items = form.items.map((item) => buildItemRequest(form.mechanic, item));
    }

    return {
        // Название необязательное: пустая строка -> null (бэк допускает tasks.name = NULL).
        name: orNull(form.name),
        // Инструкция необязательна и не зависит от типа задания (миграция 018).
        instruction: orNull(form.instruction),
        // Источник: у фиксированных — код (ссылка каноническая на фронте, на бэк не шлём),
        // у «своего» варианта — имя источника + ссылка (обязательны, см. validateTaskForm).
        source: form.source === TASK_SOURCE_CUSTOM ? orNull(form.sourceName) : form.source,
        sourceUrl: form.source === TASK_SOURCE_CUSTOM ? orNull(form.sourceUrl) : null,
        context,
        levels: form.levels,
        // Обычное задание отправляем как null (бэк трактует null как NONE).
        mechanic: form.mechanic,
        examType: form.examType === 'NONE' ? null : form.examType,
        examMechanicId: mechanic ? mechanic.id : null,
        isPrimary: form.isPrimary,
        parentTaskId: form.parentTaskId,
        items,
        topicIds: form.topicIds,
        // Имя поля DTO бэкенда (TaskCreateRequest.taskTypeIds) не меняем — только фронтенд-именование.
        taskTypeIds: form.grammarTypeIds,
        courseIds: form.courseIds?.length ? form.courseIds : undefined,
    };
}
