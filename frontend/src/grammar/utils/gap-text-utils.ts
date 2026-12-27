import type { GapItem, GapTextSegment } from '@/grammar/types';
import { GapKind, GapSegmentKind, GapStatus } from '@/grammar/types';

// Чистые функции упражнения «текст с пропусками»: нормализация ответов,
// проверка, статусы onChange/onBlur, зачёркивание банка и разбор маркеров текста.

/** Нормализация ответа: типографские апострофы → обычные, trim, нижний регистр,
 *  сжатие повторных пробелов. */
export function normalizeGapAnswer(value: string): string {
    return value
        .replace(/[\u2019\u2018]/g, "'")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
}

/** Правильно ли заполнен пропуск: ответ совпадает с любым из допустимых. */
export function isGapAnswerCorrect(gap: GapItem, value: string): boolean {
    const normalized = normalizeGapAnswer(value);
    if (normalized === '') {
        return false;
    }
    return gap.answers.some((answer) => normalizeGapAnswer(answer) === normalized);
}

/** Статус пропуска: корректный виден по ходу ввода (onChange), некорректный —
 *  только после blur, чтобы не красить поле на каждом нажатии клавиши. */
export function getGapStatus(gap: GapItem, value: string, wasBlurred: boolean): GapStatus {
    if (value.trim() === '') {
        return GapStatus.EMPTY;
    }
    if (isGapAnswerCorrect(gap, value)) {
        return GapStatus.CORRECT;
    }
    return wasBlurred ? GapStatus.INCORRECT : GapStatus.PENDING;
}

/** Слова банка, уже правильно вставленные хотя бы в один пропуск (для зачёркивания). */
export function getUsedBankWords(gaps: GapItem[], values: Record<string, string>): string[] {
    return gaps
        .filter((gap) => gap.kind === GapKind.BANK && isGapAnswerCorrect(gap, values[gap.id] ?? ''))
        .map((gap) => normalizeGapAnswer(values[gap.id] ?? ''));
}

/** Разбор текста с маркерами {[gapId]} или {[gapId|подсказка]} в сегменты
 *  (текст / пропуск). Пустые текстовые сегменты между соседними маркерами пропускаются. */
export function parseGapText(text: string): GapTextSegment[] {
    const segments: GapTextSegment[] = [];
    const regex = /\{\[([^\]]+)\]\}/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            segments.push({ kind: GapSegmentKind.TEXT, value: text.slice(lastIndex, match.index) });
        }
        const inner = match[1];
        const separatorIndex = inner.indexOf('|');
        const gapId = separatorIndex === -1 ? inner : inner.slice(0, separatorIndex);
        const hint = separatorIndex === -1 ? undefined : inner.slice(separatorIndex + 1);
        segments.push({ kind: GapSegmentKind.GAP, gapId, hint });
        lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
        segments.push({ kind: GapSegmentKind.TEXT, value: text.slice(lastIndex) });
    }
    return segments;
}
