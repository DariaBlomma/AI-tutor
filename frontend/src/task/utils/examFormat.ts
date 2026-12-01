import type { ExamFormatLayout, ExamFormatRules, ExamMechanicDropdownItem, ExamType, ItemType } from '@/task/types';
import { EXAM_INSTRUCTIONS } from '@/task/data';
import { normalizeAudioUrl } from '@/shared/utils';

// Чистые функции экзамен-форматов: разбор format_rules, подсказки, валидация ответа,
// сборка AUDIO-контекста. Зеркалят правила бэка (PairsInput/SequenceInput/PerItem validators),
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

/** Layout по механике пункта (для fallback, когда правила недоступны). */
export function inferLayoutFromItemType(itemType: ItemType): ExamFormatLayout {
    if (itemType === 'CHOICE_SEQUENCE') return 'sequence_input';
    if (itemType === 'MATCHING') return 'pairs_input';
    return 'per_item';
}

/** Сколько пунктов ожидает per_item-формат (null — если не задано). */
export function perItemCount(rules: ExamFormatRules | null): number | null {
    const count = rules?.items?.count;
    return typeof count === 'number' ? count : null;
}

/** Подсказка-пример ответа для pairs_input. */
export function pairsAnswerExample(rules: ExamFormatRules | null): string {
    return rules?.answer?.example ?? 'A3 B1 C5 D7 E2 F4';
}

/** Подсказка-пример ответа для sequence_input. */
export function sequenceAnswerExample(rules: ExamFormatRules | null): string {
    return rules?.answer?.example ?? '2314';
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
 * Валидация ответа-последовательности пар (pairs_input). Зеркалит PairsInputFormatValidator:
 * ровно `pairs` токенов «буква+цифра», буквы A..(A+pairs-1) уникальны, цифры 1..statements уникальны.
 */
export function validatePairsAnswer(answer: string, rules: ExamFormatRules | null): string | null {
    const pairs = rules?.answer?.pairs ?? 6;
    const statements = rules?.statements ?? 7;
    const trimmed = answer.trim();
    if (!trimmed) return 'Укажите ответ: пары «буква + номер» через пробел';

    const tokens = trimmed.split(/\s+/);
    if (tokens.length !== pairs) {
        return `Ответ должен содержать ровно ${pairs} пар, сейчас ${tokens.length}`;
    }
    const maxLetter = String.fromCharCode('A'.charCodeAt(0) + pairs - 1);
    const letters = new Set<string>();
    const digits = new Set<number>();
    for (const token of tokens) {
        if (!/^[A-Z][0-9]$/.test(token)) {
            return `Пара «${token}» должна быть из заглавной буквы и одной цифры (например A3)`;
        }
        const letter = token[0];
        const digit = Number(token[1]);
        if (letter < 'A' || letter > maxLetter) {
            return `Буква «${letter}» вне диапазона A–${maxLetter}`;
        }
        if (digit < 1 || digit > statements) {
            return `Цифра ${digit} вне диапазона 1–${statements}`;
        }
        if (letters.has(letter)) return `Буква «${letter}» повторяется`;
        if (digits.has(digit)) return `Цифра ${digit} повторяется`;
        letters.add(letter);
        digits.add(digit);
    }
    return null;
}

/**
 * Валидация ответа-последовательности цифр (sequence_input). Зеркалит SequenceInputFormatValidator:
 * ровно `length` цифр, каждая — из допустимых значений (по умолчанию 1,2,3).
 */
export function validateSequenceAnswer(answer: string, rules: ExamFormatRules | null): string | null {
    const length = rules?.answer?.length ?? 4;
    const rawValues = rules?.answer?.values?.length ? rules.answer.values : [1, 2, 3];
    const allowed = new Set(rawValues.map((v) => String(v)));
    const trimmed = answer.trim();
    if (!trimmed) return `Укажите ответ: ${length} цифры`;

    if (!/^[0-9]+$/.test(trimmed)) return 'Ответ должен содержать только цифры';
    if (trimmed.length !== length) {
        return `Ответ должен содержать ровно ${length} цифр, сейчас ${trimmed.length}`;
    }
    for (const ch of trimmed) {
        if (!allowed.has(ch)) {
            return `Цифра ${ch} вне допустимых значений: ${[...allowed].join(', ')}`;
        }
    }
    return null;
}

/** Сборка tasks.context для аудирования: { type:"AUDIO", url, statements? }. URL нормализуется в прямой стрим. */
export function buildAudioContext(url: string, statements?: string[]): string {
    const dto: { type: 'AUDIO'; url: string; statements?: string[] } = { type: 'AUDIO', url: normalizeAudioUrl(url.trim()) };
    const filled = (statements ?? []).map((s) => s.trim()).filter((s) => s.length > 0);
    if (filled.length) dto.statements = filled;
    return JSON.stringify(dto);
}

/**
 * Fallback-механика для режима редактирования, когда выбранная механика недоступна в дропдауне
 * (например, ARCHIVED): восстанавливаем минимальные правила по механике пункта и их количеству,
 * чтобы форма могла отрендерить поля без обращения к бэку.
 */
export function inferMechanicFallback(id: number, baseItemType: ItemType, itemCount: number): ExamMechanicDropdownItem {
    const layout = inferLayoutFromItemType(baseItemType);
    let formatRules: ExamFormatRules;
    if (layout === 'pairs_input') {
        formatRules = { layout, statements: 7, answer: { type: 'pairs', pairs: 6, example: 'A3 B1 C5 D7 E2 F4' } };
    } else if (layout === 'sequence_input') {
        formatRules = { layout, answer: { type: 'choice_sequence', length: 4, values: [1, 2, 3], example: '2314' } };
    } else {
        formatRules = {
            layout,
            items: { count: Math.max(1, itemCount) },
            answer: baseItemType === 'TFNS' ? { type: 'enum', values: ['1', '2', '3'] } : { type: 'text' },
        };
    }
    return {
        id,
        name: '',
        examTaskNumber: '',
        formatVersion: 1,
        baseItemType,
        formatRules: JSON.stringify(formatRules),
        scoring: '{}',
    };
}
