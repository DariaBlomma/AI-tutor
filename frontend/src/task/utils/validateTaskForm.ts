import type { CreateTaskFormState, TaskExamContext, TaskFormErrors, TaskItemDraft, TaskMechanic } from '@/task/types';
import { TASK_SOURCE_CUSTOM } from '@/task/types';
import { isRichTextBlank } from '@/shared/utils';
import { ANSWER_MAX_LENGTH, GAP_MARK, INSTRUCTION_MAX_LENGTH, TASK_NAME_MAX_LENGTH, TFNS_ANSWERS } from '@/task/data';
import { parseMatchingStatements, monologueImagesCount, monologueImagesRequired, validateMatchingAnswersKey } from './examFormat.ts';
import { parseGapFillLines, parseWordBank, validateGapFillPromptLine } from './gap-fill-utils.ts';
import { isTextRequiredMechanic } from './task-constraints.ts';

const blank = (value: string): boolean => value.trim().length === 0;

/** Ссылка «своего» источника: валидный абсолютный http(s) URL (зеркалит проверку TaskService.resolveSource). */
export function isValidSourceUrl(url: string): boolean {
    try {
        const uri = new URL(url.trim());
        return (uri.protocol === 'http:' || uri.protocol === 'https:') && uri.hostname.length > 0;
    } catch {
        return false;
    }
}

/** Нужен ли заданию текст-материал (tasks.context type=TEXT) — по механике задания. */
export function needsText(mechanic: TaskMechanic): boolean {
    return isTextRequiredMechanic(mechanic);
}

function validateItem(mechanic: TaskMechanic, item: TaskItemDraft): string | null {
    switch (mechanic) {
        case 'WORD_FORMATION':
        case 'GAP_FILL':
            if (blank(item.prompt)) return 'Заполните предложение с пропуском';
            if (!item.prompt.includes(GAP_MARK)) return `В предложении отсутствует маркер пропуска «${GAP_MARK}»`;
            if (blank(item.answer)) return 'Укажите ответ';
            if (item.answer.trim().length > ANSWER_MAX_LENGTH) return `Ответ длиннее ${ANSWER_MAX_LENGTH} символов`;
            // Слово-база обязательна только у WORD_FORMATION (data.base на бэке); у GAP_FILL
            // поля на форме нет, бэк его не требует — ValidateGapFill: только prompt+answer.
            if (mechanic === 'WORD_FORMATION' && blank(item.base)) return 'Укажите слово-базу';
            return null;
        case 'TFNS':
            if (blank(item.prompt)) return 'Введите утверждение';
            // Бэк принимает только TRUE / FALSE / NOT STATED (TaskContentValidator.validateTfns),
            // ответ выбирается чипами — пустой = не выбран.
            if (!TFNS_ANSWERS.includes(item.answer.toUpperCase() as (typeof TFNS_ANSWERS)[number])) {
                return 'Выберите правильный ответ: TRUE, FALSE или NOT STATED';
            }
            return null;
        default:
            return null;
    }
}

/**
 * Локальная валидация перед POST/PUT /api/tasks (зеркалит правила бэка).
 * Для экзамен-заданий проверка формата идёт по format_rules выбранной механики
 * (matching / пункты), для обычных — прежние правила TaskContentValidator.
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

    // Источник: у «своего» варианта имя и ссылка обязательны, ссылка — абсолютный http(s) URL.
    if (form.source === TASK_SOURCE_CUSTOM) {
        if (blank(form.sourceName)) {
            errors.source = 'Укажите название источника';
        }
        if (blank(form.sourceUrl)) {
            errors.sourceUrl = 'Укажите ссылку на источник';
        } else if (!isValidSourceUrl(form.sourceUrl)) {
            errors.sourceUrl = 'Ссылка должна начинаться с http:// или https://';
        }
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

        // Устная часть, «Задать вопросы»: пункты (опоры для вопросов) из textarea —
        // по одному на строку, ровно items.count из format_rules, как у утверждений matching.
        if (rules.layout === 'speaking_questions') {
            const prompts = parseMatchingStatements(form.speakingQuestions);
            if (!prompts.length) {
                errors.questions = 'Введите пункты — по одному на строку';
                return errors;
            }
            const expected = typeof rules.items?.count === 'number' ? rules.items.count : null;
            if (expected != null && prompts.length !== expected) {
                errors.questions = `Ожидается ${expected} пунктов, сейчас ${prompts.length}`;
            }
            return errors;
        }

        // Устная часть, «Интервью»: аудио (ссылка или файл) + обязательная расшифровка записи.
        if (rules.layout === 'speaking_interview') {
            if (blank(form.audioUrl)) errors.audio = 'Добавьте аудио: ссылку или файл';
            if (isRichTextBlank(form.transcript)) errors.transcript = 'Укажите расшифровку записи';
            return errors;
        }

        // Устная часть, «Монолог»: rich-описание задания (+ картинки по format_rules.images —
        // у ЕГЭ ровно count, у ОГЭ поле картинок не запрашивается вовсе).
        if (rules.layout === 'speaking_monologue') {
            if (isRichTextBlank(form.monologueDescription)) {
                errors.monologueDescription = 'Заполните описание задания';
            }
            const imagesRequired = monologueImagesRequired(rules);
            const imagesCount = monologueImagesCount(rules);
            if (imagesRequired || form.monologueImageUrls.length > 0) {
                if (form.monologueImageUrls.length === 0) {
                    errors.monologueImages = `Загрузите ${imagesCount > 1 ? `${imagesCount} картинки` : 'картинку'}`;
                } else if (imagesCount > 0 && form.monologueImageUrls.length !== imagesCount) {
                    errors.monologueImages = `Картинок должно быть ровно ${imagesCount}, сейчас ${form.monologueImageUrls.length}`;
                }
            }
            return errors;
        }

        // Чтение вслух и личное письмо: rich-текст задания, обязательное поле
        // (пустота — по тексту без тегов, как у расшифровки).
        if (rules.layout === 'manual_text') {
            if (isRichTextBlank(form.manualText)) errors.manualText = 'Заполните текст задания';
            return errors;
        }

        // Эссе: два rich-описания (таблица/график) + ровно 2 картинки.
        if (rules.layout === 'essay') {
            const missing: string[] = [];
            if (isRichTextBlank(form.essayTableDescription)) missing.push('таблицы');
            if (isRichTextBlank(form.essayChartDescription)) missing.push('графика');
            if (missing.length === 2) {
                errors.essayDescriptions = 'Заполните описания обоих вариантов задания';
            } else if (missing.length === 1) {
                errors.essayDescriptions = `Заполните описание ${missing[0]}`;
            }
            if (form.essayImageUrls.length !== 2) {
                errors.essayImages = `Картинок должно быть ровно 2 (таблица и график), сейчас ${form.essayImageUrls.length}`;
            }
            return errors;
        }

        if (rules.layout === 'matching') {
            // Аудирование matching: аудио (ссылка или файл на сервере) + расшифровка
            // + утверждения (построчно) + ответы «1A 2B …».
            // Расшифровка — HTML из rich-text редактора: пустота проверяется по тексту без тегов.
            if (blank(form.audioUrl)) errors.audio = 'Добавьте аудио: ссылку или файл';
            if (isRichTextBlank(form.transcript)) errors.transcript = 'Укажите расшифровку записи';
            const statements = parseMatchingStatements(form.matchingStatements);
            if (!statements.length) {
                errors.statements = 'Введите утверждения — по одному на строку';
            } else {
                const expected = typeof rules.items?.count === 'number' ? rules.items.count : null;
                if (expected != null && statements.length !== expected) {
                    errors.statements = `Ожидается ${expected} утверждений, сейчас ${statements.length}`;
                }
                // Ключ ответа: пар ровно rules.answer.pairs (утверждений больше — лишние без пары).
                const answerError = validateMatchingAnswersKey(form.matchingAnswers, rules);
                if (answerError) errors.answers = answerError;
            }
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
                const message = validateItem(form.mechanic, item);
                if (message) errors.items[item.id] = message;
            }
        });
        // Чтение (TFNS) — rich-текст материала обязателен (пустота — по тексту без тегов).
        if (form.mechanic === 'TFNS' && isRichTextBlank(form.materialText)) {
            errors.text = 'Текст обязателен для чтения (TFNS)';
        }
        return errors;
    }

    // Обычный gap fill: пункты редактируются textarea (предложения/ответы/пояснения + банк слов).
    if (form.mechanic === 'GAP_FILL') {
        const sentences = parseGapFillLines(form.gapFillSentences);
        const answers = parseGapFillLines(form.gapFillAnswers);
        const explanations = parseGapFillLines(form.gapFillExplanations);

        if (!sentences.length) {
            errors.gapFillSentences = 'Введите предложения — по одному на строку';
        } else {
            // Каждая строка: пропуск «___» обязателен; в режиме банка слов подсказок в скобках быть не должно.
            const sentenceError = sentences
                .map((line) => validateGapFillPromptLine(line, form.gapFillMode))
                .find((message) => message !== null);
            if (sentenceError) errors.gapFillSentences = sentenceError;
        }

        if (!answers.length) {
            errors.gapFillAnswers = 'Введите ответы — по одному на строку';
        } else if (answers.length !== sentences.length) {
            errors.gapFillAnswers = `Ответов (${answers.length}) должно быть столько же, сколько предложений (${sentences.length})`;
        } else if (answers.some((answer) => answer.trim().length > ANSWER_MAX_LENGTH)) {
            errors.gapFillAnswers = `Ответ длиннее ${ANSWER_MAX_LENGTH} символов`;
        }

        if (explanations.length && explanations.length !== sentences.length) {
            errors.gapFillExplanations = `Пояснений (${explanations.length}) должно быть столько же, сколько предложений (${sentences.length})`;
        }

        // Банк слов: только в режиме word_bank, непустой список через запятую.
        if (form.gapFillMode === 'word_bank' && parseWordBank(form.gapFillWordBank).length === 0) {
            errors.gapFillWordBank = 'Укажите слова банка — через запятую';
        }

        return errors;
    }

    // Обычное задание (examType=NONE) — прежние правила по пунктам и тексту.
    form.items.forEach((item) => {
        const message = validateItem(form.mechanic, item);
        if (message) errors.items[item.id] = message;
    });

    if (!form.items.length) {
        errors.text = 'Добавьте хотя бы один пункт задания';
    } else if (needsText(form.mechanic) && isRichTextBlank(form.materialText)) {
        errors.text = 'Текст обязателен для TFNS / MATCHING';
    }

    return errors;
}

export function isFormValid(errors: TaskFormErrors, grammarTypesSelected: boolean): boolean {
    return (
        !errors.name &&
        !errors.instruction &&
        !errors.levels &&
        !errors.source &&
        !errors.sourceUrl &&
        !errors.text &&
        !errors.itemsCount &&
        !errors.examMechanic &&
        !errors.audio &&
        !errors.transcript &&
        !errors.statements &&
        !errors.answers &&
        !errors.questions &&
        !errors.monologueDescription &&
        !errors.monologueImages &&
        !errors.manualText &&
        !errors.essayDescriptions &&
        !errors.essayImages &&
        !errors.gapFillSentences &&
        !errors.gapFillAnswers &&
        !errors.gapFillWordBank &&
        !errors.gapFillExplanations &&
        Object.keys(errors.items).length === 0 &&
        grammarTypesSelected
    );
}
