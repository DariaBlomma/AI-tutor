import type { ExamFormatLayout, ExamFormatRules, ExamMechanicDropdownItem, ExamType, ItemType } from '@/task/types';
import { EXAM_INSTRUCTIONS } from '@/task/data';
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

/** Layout по механике пункта (для fallback, когда правила недоступны). */
export function inferLayoutFromItemType(itemType: ItemType): ExamFormatLayout {
    return itemType === 'MATCHING' ? 'matching' : 'per_item';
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
 * Валидация ответа matching одной строкой пар «цифра+буква» (например 1A 2B 3C):
 * ровно `itemCount` пар, номера пунктов 1..N без повторов. Зеркалит парсер бэка
 * (StudentExecutionService.parseMatchingPairs) — формат ответа един для учителя и ученика.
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
        if (position < 1 || position > itemCount) {
            return `Номер ${position} вне диапазона 1–${itemCount}`;
        }
        if (seen.has(position)) return `Номер ${position} повторяется`;
        seen.add(position);
    }
    if (tokens.length !== itemCount) {
        return `Ответ должен содержать ровно ${itemCount} пар, сейчас ${tokens.length}`;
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

/** Ответы-пары одной строкой («1A 2B 3C») из эталонов пунктов (data.correctAnswer). */
export function buildMatchingAnswers(answers: string[]): string {
    return answers
        .map((answer, index) => `${index + 1}${answer.trim().toUpperCase()}`)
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
 * Fallback-механика для режима редактирования, когда выбранная механика недоступна в дропдауне
 * (например, ARCHIVED): восстанавливаем минимальные правила по механике пункта и их количеству,
 * чтобы форма могла отрендерить поля без обращения к бэку.
 */
export function inferMechanicFallback(id: number, baseItemType: ItemType, itemCount: number): ExamMechanicDropdownItem {
    const layout = inferLayoutFromItemType(baseItemType);
    let formatRules: ExamFormatRules;
    if (layout === 'matching') {
        formatRules = {
            layout,
            items: { count: Math.max(1, itemCount) },
            answer: { type: 'enum', range: ['A', 'F'], example: '1A 2B 3C' },
        };
    } else {
        formatRules = {
            layout,
            items: { count: Math.max(1, itemCount) },
            answer: baseItemType === 'TFNS' ? { type: 'enum', values: ['1', '2', '3'] } : { type: 'text' },
        };
    }
    return {
        id,
        mechanicKey: '',
        name: '',
        examTaskNumber: '',
        formatVersion: 1,
        baseItemType,
        formatRules: JSON.stringify(formatRules),
        scoring: '{}',
    };
}
