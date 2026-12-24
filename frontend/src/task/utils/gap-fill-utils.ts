import { GAP_MARK } from '@/task/data';
import type { GapFillHintsMode } from '@/task/types';

// Чистые функции gap fill: разбор/сборка textarea-полей конструктора и валидация.
// Формат ввода — нумерованный список «1. …» по одному пункту на строку (тот же, что
// у утверждений matching и вопросов устного «Диалог-расспроса»); нумерация отбрасывается.
// На бэке всё раскладывается в существующий контракт (task_items prompt/correctAnswer/data
// + tasks.context.wordBank), поэтому старые задания читаются и редактируются без миграции.

/** Строки textarea «1. …» -> список текстов (нумерация и пустые строки отбрасываются). */
export function parseGapFillLines(text: string): string[] {
    return text
        .split('\n')
        .map((line) => line.replace(/^\s*\d+\s*[.)]\s*/, '').trim())
        .filter((line) => line.length > 0);
}

/** Список текстов -> строки textarea с нумерацией («1. …\n2. …») — для гидратации формы. */
export function buildGapFillNumberedText(lines: string[]): string {
    return lines.filter((line) => line.trim().length > 0).map((line, index) => `${index + 1}. ${line}`).join('\n');
}

/** Строка банка слов через запятую -> список слов (пустые отбрасываются, дубли не убираем). */
export function parseWordBank(text: string): string[] {
    return text
        .split(',')
        .map((word) => word.trim())
        .filter((word) => word.length > 0);
}

/**
 * Валидация textarea «Предложения» одного пункта gap fill: строка обязана содержать пропуск
 * «___» и не должна нести подсказку в скобках в режиме банка слов (она дезориентирует ученика —
 * банк показывается отдельно, а не в тексте). Возвращает текст ошибки или null.
 */
export function validateGapFillPromptLine(line: string, mode: GapFillHintsMode): string | null {
    if (!line.includes(GAP_MARK)) {
        return `В предложении нет пропуска «${GAP_MARK}»`;
    }
    if (mode === 'word_bank' && /\([^()]*\)/.test(line)) {
        return 'В режиме банка слов уберите подсказку из скобок';
    }
    return null;
}
