import type { ExamFormatLayout, ExamFormatRules, ExamMechanicDropdownItem, ExamType, TaskMechanic } from '@/task/types';
import { EXAM_INSTRUCTIONS, TASK_MECHANICS_CHIP_LABELS } from '@/task/data';
import { normalizeAudioUrl } from '@/shared/utils';

// Чистые функции экзамен-форматов: разбор format_rules, подсказки, валидация ответа,
// сборка AUDIO-контекста. Зеркалят правила бэка (Matching/PerItem validators),
// чтобы форма ловила ошибки до отправки.

/** Разбор JSON-строки format_rules механики (битый JSON/не-объект -> null). */
export function parseExamFormatRules(json: string | null | undefined): ExamFormatRules | null {
    if (!json || !json.trim()) return null;
    try {
        const parsed: unknown = JSON.parse(json);
        if (typeof parsed !== 'object' || parsed === null) return null;
        const rules = parsed as ExamFormatRules;
        if (!rules.layout) return null;
        return rules;
    } catch {
        return null;
    }
}

/** Инструкция для ученика по выбранной экзамен-механике (по examType + номеру задания) или null. */
export function examInstructionFor(examType: ExamType, examTaskNumber: string): string | null {
    const number = examTaskNumber.trim();
    const entry = EXAM_INSTRUCTIONS.find((e) => e.examType === examType && e.examTaskNumber === number);
    return entry ? entry.instruction : null;
}

/** Layout по механике задания (для fallback, когда правила недоступны). */
export function inferLayoutFromMechanic(mechanic: TaskMechanic): ExamFormatLayout {
    if (mechanic === 'MATCHING') return 'matching';
    if (mechanic === 'SPEAKING_QUESTIONS') return 'speaking_questions';
    if (mechanic === 'SPEAKING_INTERVIEW') return 'speaking_interview';
    if (mechanic === 'SPEAKING_MONOLOGUE') return 'speaking_monologue';
    if (mechanic === 'READING_ALOUD' || mechanic === 'PERSONAL_LETTER') return 'manual_text';
    if (mechanic === 'ESSAY') return 'essay';
    return 'per_item';
}

/** Задание ручной проверки (устная часть, письмо, эссе): сдаётся учителю, баллы — в проверке. */
export function isManualReviewMechanic(mechanic: TaskMechanic): boolean {
    return (
        mechanic === 'SPEAKING_QUESTIONS'
        || mechanic === 'SPEAKING_INTERVIEW'
        || mechanic === 'SPEAKING_MONOLOGUE'
        || mechanic === 'READING_ALOUD'
        || mechanic === 'PERSONAL_LETTER'
        || mechanic === 'ESSAY'
    );
}

/** Задание ручной проверки с plain-text материалом из textarea (чтение вслух, личное письмо). */
export function isManualTextMechanic(mechanic: TaskMechanic): boolean {
    return mechanic === 'READING_ALOUD' || mechanic === 'PERSONAL_LETTER';
}

/**
 * Подпись чипа механики. У MATCHING технический ключ неоднозначен (аудирование/чтение),
 * поэтому при известной экзамен-механике показываем её имя из каталога («1. Аудирование») —
 * то же, что видно в дропдауне механик. Остальным механикам — обычная подпись.
 */
export function mechanicChipLabel(mechanic: TaskMechanic, examMechanicName?: string | null): string {
    if (mechanic === 'MATCHING' && examMechanicName?.trim()) {
        return examMechanicName;
    }
    return TASK_MECHANICS_CHIP_LABELS[mechanic];
}

/** Номер задания как число для сортировки; нечисловой номер уходит в конец своей группы. */
function examTaskNumberOrder(examTaskNumber: string): number {
    const value = Number(examTaskNumber);
    return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
}

/**
 * Порядок экзамен-механик в дропдаунах формы: обычные — в исходном порядке (как пришли с бэка),
 * ручной проверки — всегда последними и между собой по номеру задания («…Задание 2» выше «…Задания 3»).
 */
export function sortExamMechanicsForDropdown(mechanics: ExamMechanicDropdownItem[]): ExamMechanicDropdownItem[] {
    const regular = mechanics.filter((m) => !isManualReviewMechanic(m.mechanic));
    const manual = mechanics
        .filter((m) => isManualReviewMechanic(m.mechanic))
        .sort((a, b) => examTaskNumberOrder(a.examTaskNumber) - examTaskNumberOrder(b.examTaskNumber));
    return [...regular, ...manual];
}

/** Сколько пунктов ожидает формат (null — если не задано). */
export function perItemCount(rules: ExamFormatRules | null): number | null {
    const count = rules?.items?.count;
    return typeof count === 'number' ? count : null;
}

/**
 * Опции чипов для экзамен-TFNS (answer.type=enum): 1/2/3 -> «1 — True» и т.д.
 * Если values нет — дефолт 1/2/3. Прочие значения показываем как есть.
 */
export function tfnsChipOptions(rules: ExamFormatRules | null): Array<{ value: string; label: string }> {
    const raw = rules?.answer?.values?.length ? rules.answer.values : [1, 2, 3];
    const labels: Record<string, string> = {
        '1': '1 — True',
        '2': '2 — False',
        '3': '3 — Not stated',
    };
    return raw.map((v) => {
        const value = String(v);
        return { value, label: labels[value] ?? value };
    });
}

/**
 * Валидация ответа matching одной строкой пар «цифра+буква» (например 1A 2B 3C) на экране
 * ученика: формат пар, номера утверждений без повторов в 1..itemCount. Число пар и буквы
 * строго сверяет бэкенд по ключу задания — здесь только формат, как договорились.
 */
export function validateMatchingAnswer(answer: string, itemCount: number): string | null {
    const trimmed = answer.trim();
    if (!trimmed) return 'Укажите ответ: пары «цифра + буква» через пробел (например 1A 2B 3C)';

    const tokens = trimmed.split(/\s+/);
    const seen = new Set<number>();
    for (const token of tokens) {
        if (!/^\d+[A-Za-z]$/.test(token)) {
            return `Пара «${token}» должна быть из номера и буквы (например 1A)`;
        }
        const position = Number(token.slice(0, -1));
        if (itemCount > 0 && (position < 1 || position > itemCount)) {
            return `Номер ${position} вне диапазона 1–${itemCount}`;
        }
        if (seen.has(position)) return `Номер ${position} повторяется`;
        seen.add(position);
    }
    return null;
}

/**
 * Строгая валидация ключа ответа matching в форме учителя (зеркалит MatchingFormatValidator):
 * пар ровно rules.answer.pairs (у ОГЭ правило пока мягкое — по паре на утверждение),
 * буквы из answer.range, без повторов при letterOnce; номера — без повторов в 1..items.count.
 */
export function validateMatchingAnswersKey(answer: string, rules: ExamFormatRules | null): string | null {
    const statementsCount = rules?.items?.count ?? 0;
    const pairsExpected = rules?.answer?.pairs ?? statementsCount;
    const range = rules?.answer?.range;
    const letterOnce = rules?.answer?.letterOnce ?? false;

    const trimmed = answer.trim();
    if (!trimmed) return 'Укажите ответ: пары «цифра + буква» через пробел (например 1A 2B 3C)';

    const tokens = trimmed.split(/\s+/);
    const seenPositions = new Set<number>();
    const seenLetters = new Set<string>();
    for (const token of tokens) {
        if (!/^\d+[A-Za-z]$/.test(token)) {
            return `Пара «${token}» должна быть из номера и буквы (например 1A)`;
        }
        const position = Number(token.slice(0, -1));
        const letter = token.slice(-1).toUpperCase();
        if (statementsCount > 0 && (position < 1 || position > statementsCount)) {
            return `Номер ${position} вне диапазона 1–${statementsCount}`;
        }
        if (seenPositions.has(position)) return `Номер ${position} повторяется`;
        seenPositions.add(position);
        if (range && (letter < range[0].toUpperCase() || letter > range[1].toUpperCase())) {
            return `Буква «${letter}» вне диапазона ${range[0]}–${range[1]}`;
        }
        if (letterOnce) {
            if (seenLetters.has(letter)) return `Буква «${letter}» повторяется`;
            seenLetters.add(letter);
        }
    }
    if (pairsExpected > 0 && tokens.length !== pairsExpected) {
        return `Ответ должен содержать ровно ${pairsExpected} пар, сейчас ${tokens.length}`;
    }
    return null;
}

/** Утверждения из textarea (по одному на строку); необязательный префикс «N. » отбрасывается. */
export function parseMatchingStatements(text: string): string[] {
    return text
        .split('\n')
        .map((line) => line.replace(/^\s*\d+\s*[.)]\s*/, '').trim())
        .filter((line) => line.length > 0);
}

/** Нумерованный список утверждений для textarea («1. …\n2. …») — обратно к parseMatchingStatements. */
export function buildMatchingStatements(statements: string[]): string {
    return statements.map((statement, index) => `${index + 1}. ${statement}`).join('\n');
}

/** Ключ ответа одной строкой («1A 2B 3C») из эталонов пунктов; «лишние» утверждения (без эталона) пропускаются. */
export function buildMatchingAnswers(answers: Array<string | null | undefined>): string {
    return answers
        .map((answer, index) => ({ letter: (answer ?? '').trim().toUpperCase(), position: index + 1 }))
        .filter((entry) => entry.letter.length > 0)
        .map((entry) => `${entry.position}${entry.letter}`)
        .join(' ');
}

/**
 * Сборка tasks.context для аудирования: { type:"AUDIO", audioUrl, transcript? }.
 * URL нормализуется в прямой стрим.
 */
export function buildAudioContext(url: string, transcript?: string): string {
    const dto: { type: 'AUDIO'; audioUrl: string; transcript?: string } = {
        type: 'AUDIO',
        audioUrl: normalizeAudioUrl(url.trim()),
    };
    const trimmedTranscript = transcript?.trim();
    if (trimmedTranscript) dto.transcript = trimmedTranscript;
    return JSON.stringify(dto);
}

/**
 * Сборка tasks.context для устного монолога: { type:"SPEAKING", description (rich-текст),
 * imageUrls?: ["/image/files/{publicId}", ...] }. Картинки только загруженные на сервер
 * (внешние ссылки бэк отвергает), серверных URL передаём как есть.
 */
export function buildMonologueContext(description: string, imageUrls: string[]): string {
    const dto: { type: 'SPEAKING'; description: string; imageUrls?: string[] } = {
        type: 'SPEAKING',
        description: description.trim(),
    };
    const urls = imageUrls.map((url) => url.trim()).filter(Boolean);
    if (urls.length) dto.imageUrls = urls;
    return JSON.stringify(dto);
}

/**
 * Сборка tasks.context для чтения вслух и письма (manual_text): { type:"SPEAKING",
 * description } — обычный текст из textarea (не rich). Картинок нет.
 */
export function buildManualTextContext(description: string): string {
    return JSON.stringify({ type: 'SPEAKING', description: description.trim() });
}

/**
 * Сборка tasks.context для эссе: { type:"ESSAY", tableDescription, chartDescription,
 * imageUrls (ровно 2: [0] — таблица, [1] — график) }. Картинки — только загруженные на сервер.
 */
export function buildEssayContext(tableDescription: string, chartDescription: string, imageUrls: string[]): string {
    const dto: { type: 'ESSAY'; tableDescription: string; chartDescription: string; imageUrls: string[] } = {
        type: 'ESSAY',
        tableDescription: tableDescription.trim(),
        chartDescription: chartDescription.trim(),
        imageUrls: imageUrls.map((url) => url.trim()).filter(Boolean),
    };
    return JSON.stringify(dto);
}

/** Картинки требуются механикой (format_rules.images.required, по умолчанию false). */
export function monologueImagesRequired(rules: ExamFormatRules | null): boolean {
    return rules?.images?.required ?? false;
}

/** Сколько картинок ровно требуется (format_rules.images.count; 0 — не задано). */
export function monologueImagesCount(rules: ExamFormatRules | null): number {
    const count = rules?.images?.count;
    return typeof count === 'number' && count > 0 ? count : 0;
}

/**
 * Fallback-механика для режима редактирования, когда выбранная механика недоступна в дропдауне
 * (например, ARCHIVED): восстанавливаем минимальные правила по механике задания и их количеству,
 * чтобы форма могла отрендерить поля без обращения к бэку.
 */
export function inferMechanicFallback(id: number, baseMechanic: TaskMechanic, itemCount: number): ExamMechanicDropdownItem {
    const layout = inferLayoutFromMechanic(baseMechanic);
    let formatRules: ExamFormatRules;
    if (layout === 'matching') {
        formatRules = {
            layout,
            items: { count: Math.max(1, itemCount) },
            answer: { type: 'enum', range: ['A', 'F'], example: '1A 2B 3C' },
        };
    } else if (layout === 'speaking_questions') {
        formatRules = { layout, items: { count: Math.max(1, itemCount) } };
    } else if (layout === 'speaking_interview') {
        formatRules = { layout, audio: { required: true } };
    } else if (layout === 'speaking_monologue') {
        formatRules = { layout };
    } else if (layout === 'manual_text') {
        formatRules = { layout };
    } else if (layout === 'essay') {
        formatRules = { layout, images: { required: true, count: 2 } };
    } else {
        formatRules = {
            layout,
            items: { count: Math.max(1, itemCount) },
            answer: baseMechanic === 'TFNS' ? { type: 'enum', values: ['1', '2', '3'] } : { type: 'text' },
        };
    }
    return {
        id,
        mechanicKey: '',
        name: '',
        examTaskNumber: '',
        formatVersion: 1,
        mechanic: baseMechanic,
        formatRules: JSON.stringify(formatRules),
        scoring: '{}',
    };
}
