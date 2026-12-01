import type { ItemType, TaskItemDraft } from '@/task/types';
import { ANSWER_MAX_LENGTH, GAP_MARK, INSTRUCTION_MAX_LENGTH, TASK_NAME_MAX_LENGTH, TFNS_ANSWERS, isTextRequiredItem } from '@/task/data';
import { validatePairsAnswer, validateSequenceAnswer } from './examFormat';
import type { CreateTaskFormState, TaskExamContext } from '@/task/hooks/useCreateTask';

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
    /** Ошибка URL аудио (аудирование). */
    audio?: string;
    /** Ошибка списка утверждений (аудирование: ровно N утверждений). */
    statements?: string;
    /** Ошибка ответа-последовательности (pairs_input/sequence_input). */
    answer?: string;
    /** id пункта -> текст ошибки (подсветка карточки). */
    items: Record<number, string>;
}

const blank = (value: string): boolean => value.trim().length === 0;

/** Нужен ли заданию текст-материал (tasks.context type=TEXT) — по механике пункта. */
export function needsText(itemType: ItemType): boolean {
    return isTextRequiredItem(itemType);
}

function validateItem(item: TaskItemDraft): string | null {
    switch (item.itemType) {
        case 'WORD_FORMATION':
        case 'GAP_FILL':
            if (blank(item.prompt)) return 'Заполните предложение с пропуском';
            if (!item.prompt.includes(GAP_MARK)) return `В предложении отсутствует маркер пропуска «${GAP_MARK}»`;
            if (blank(item.answer)) return 'Укажите ответ';
            if (item.answer.trim().length > ANSWER_MAX_LENGTH) return `Ответ длиннее ${ANSWER_MAX_LENGTH} символов`;
            if (item.itemType === 'WORD_FORMATION' && blank(item.base)) return 'Укажите слово-базу';
            return null;
        case 'TFNS':
            if (blank(item.prompt)) return 'Введите утверждение';
            // Бэк принимает только TRUE / FALSE / NOT STATED (TaskContentValidator.validateTfns),
            // ответ выбирается чипами — пустой = не выбран.
            if (!TFNS_ANSWERS.includes(item.answer.toUpperCase() as (typeof TFNS_ANSWERS)[number])) {
                return 'Выберите правильный ответ: TRUE, FALSE или NOT STATED';
            }
            return null;
        case 'MATCHING':
            if (blank(item.leftLabel)) return 'Заполните левую часть пары';
            if (blank(item.rightLabel)) return 'Заполните правую часть пары';
            return null;
        default:
            // CHOICE_SEQUENCE валидируется на уровне формата (sequence_input), не по пункту.
            return null;
    }
}

/**
 * Локальная валидация перед POST/PUT /api/tasks (зеркалит правила бэка).
 * Для экзамен-заданий проверка формата идёт по format_rules выбранной механики
 * (пары / последовательность цифр / пункты), для обычных — прежние правила TaskContentValidator.
 */
export function validateTaskForm(form: CreateTaskFormState, exam: TaskExamContext): TaskFormErrors {
    const errors: TaskFormErrors = { items: {} };

    if (form.name.trim().length > TASK_NAME_MAX_LENGTH) errors.name = `Название не длиннее ${TASK_NAME_MAX_LENGTH} символов`;
    // Инструкция необязательна — проверяем только лимит (@Size(max=1000) на бэке).
    if (form.instruction.trim().length > INSTRUCTION_MAX_LENGTH) {
        errors.instruction = `Инструкция не длиннее ${INSTRUCTION_MAX_LENGTH} символов`;
    }

    // Уровень языка обязателен с миграции 021 (@NotEmpty на бэке), максимум 2.
    if (form.levels.length === 0) {
        errors.levels = 'Выберите хотя бы один уровень языка';
    } else if (form.levels.length > 2) {
        errors.levels = 'Максимум 2 уровня языка';
    }

    const isExam = form.examType !== 'NONE';

    if (isExam) {
        if (!exam.mechanic) {
            errors.examMechanic = 'Выберите экзамен-механику';
            return errors;
        }
        const rules = exam.rules;
        if (!rules) {
            errors.examMechanic = 'Не удалось прочитать правила формата механики';
            return errors;
        }

        if (rules.layout === 'pairs_input') {
            if (blank(form.audioUrl)) errors.audio = 'Укажите URL аудио';
            // Ровно N утверждений (format_rules.statements), каждое непустое.
            const statementsCount = typeof rules.statements === 'number' ? rules.statements : 7;
            const filledStatements = form.examStatements.filter((s) => !blank(s)).length;
            if (form.examStatements.length !== statementsCount || filledStatements !== statementsCount) {
                errors.statements = `Заполните все ${statementsCount} утверждений`;
            }
            const answerError = validatePairsAnswer(form.pairsAnswer, rules);
            if (answerError) errors.answer = answerError;
            return errors;
        }

        if (rules.layout === 'sequence_input') {
            if (blank(form.audioUrl)) errors.audio = 'Укажите URL аудио';
            const answerError = validateSequenceAnswer(form.sequenceAnswer, rules);
            if (answerError) errors.answer = answerError;
            return errors;
        }

        // per_item: фиксированное количество пунктов (format_rules.items.count) и формат ответа.
        const expected = typeof rules.items?.count === 'number' ? rules.items.count : null;
        if (expected != null && form.items.length !== expected) {
            errors.itemsCount = `Ожидается ${expected} пунктов, сейчас ${form.items.length}`;
        }
        const enumValues = rules.answer?.type === 'enum' ? (rules.answer.values ?? []).map(String) : null;
        form.items.forEach((item) => {
            if (enumValues) {
                if (blank(item.prompt)) {
                    errors.items[item.id] = 'Введите утверждение';
                } else if (blank(item.answer)) {
                    errors.items[item.id] = 'Выберите ответ';
                } else if (!enumValues.includes(item.answer.trim())) {
                    errors.items[item.id] = `Ответ должен быть одним из: ${enumValues.join(', ')}`;
                }
            } else {
                const message = validateItem(item);
                if (message) errors.items[item.id] = message;
            }
        });
        // Чтение (TFNS) — текст-материал обязателен.
        if (form.itemType === 'TFNS' && blank(form.materialText)) {
            errors.text = 'Текст обязателен для чтения (TFNS)';
        }
        return errors;
    }

    // Обычное задание (examType=NONE) — прежние правила по пунктам и тексту.
    form.items.forEach((item) => {
        const message = validateItem(item);
        if (message) errors.items[item.id] = message;
    });

    if (!form.items.length) {
        errors.text = 'Добавьте хотя бы один пункт задания';
    } else if (needsText(form.itemType) && blank(form.materialText)) {
        errors.text = 'Текст обязателен для TFNS / MATCHING';
    }

    return errors;
}

export function isFormValid(errors: TaskFormErrors, grammarTypesSelected: boolean): boolean {
    return (
        !errors.name &&
        !errors.instruction &&
        !errors.levels &&
        !errors.text &&
        !errors.itemsCount &&
        !errors.examMechanic &&
        !errors.audio &&
        !errors.statements &&
        !errors.answer &&
        Object.keys(errors.items).length === 0 &&
        grammarTypesSelected
    );
}
