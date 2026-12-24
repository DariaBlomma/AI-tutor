import type { GapFillContentDto, MatchingDataDto, TaskContextDto, WordFormationContentDto } from '@/task/types';

// Разбор JSON-полей детальной карточки задания (TaskResponse.context / TaskItemResponse.data).
// Бэк хранит их как JSONB — на фронте приводим к типизированным DTO; битый JSON
// (или не-объект) молча превращаем в null, чтобы просмотр задания не падал из-за данных.

/** tasks.context -> TaskContextDto | null (пусто/битый JSON -> null). Поддерживает TEXT, AUDIO и SPEAKING. */
export function parseTaskContext(json: string | null): TaskContextDto | null {
    const parsed = parseJsonObject(json);
    if (!parsed) return null;

    // Аудирование: { type:"AUDIO", audioUrl (или url у старых данных), transcript?, title? }.
    const audioUrl = typeof parsed.audioUrl === 'string' && parsed.audioUrl.trim()
        ? parsed.audioUrl
        : typeof parsed.url === 'string' && parsed.url.trim() ? parsed.url : null;
    if (parsed.type === 'AUDIO' && audioUrl) {
        const audio: TaskContextDto = { type: 'AUDIO', url: audioUrl, audioUrl };
        if (typeof parsed.title === 'string' && parsed.title.trim()) audio.title = parsed.title;
        if (typeof parsed.transcript === 'string' && parsed.transcript.trim()) audio.transcript = parsed.transcript;
        return audio;
    }

    // Устный монолог / чтение вслух / письмо: { type:"SPEAKING", description (rich или обычный
    // текст), imageUrls? }.
    if (parsed.type === 'SPEAKING') {
        const speaking: TaskContextDto = { type: 'SPEAKING' };
        if (typeof parsed.description === 'string' && parsed.description.trim()) {
            speaking.description = parsed.description;
        }
        if (Array.isArray(parsed.imageUrls)) {
            speaking.imageUrls = parsed.imageUrls.filter((u): u is string => typeof u === 'string' && u.trim() !== '');
        }
        return speaking.description ? speaking : null;
    }

    // Эссе: { type:"ESSAY", tableDescription, chartDescription, imageUrls (2: таблица, график) }.
    if (parsed.type === 'ESSAY') {
        const essay: TaskContextDto = { type: 'ESSAY' };
        if (typeof parsed.tableDescription === 'string' && parsed.tableDescription.trim()) {
            essay.tableDescription = parsed.tableDescription;
        }
        if (typeof parsed.chartDescription === 'string' && parsed.chartDescription.trim()) {
            essay.chartDescription = parsed.chartDescription;
        }
        if (Array.isArray(parsed.imageUrls)) {
            essay.imageUrls = parsed.imageUrls.filter((u): u is string => typeof u === 'string' && u.trim() !== '');
        }
        return essay.tableDescription || essay.chartDescription ? essay : null;
    }

    // Текст: { type:"TEXT", text?, headings?, wordBank?, title? }.
    const context: TaskContextDto = { type: 'TEXT' };
    if (typeof parsed.text === 'string') context.text = parsed.text;
    if (Array.isArray(parsed.headings)) {
        context.headings = parsed.headings.filter((h): h is string => typeof h === 'string');
    }
    if (Array.isArray(parsed.wordBank)) {
        context.wordBank = parsed.wordBank.filter((w): w is string => typeof w === 'string');
    }
    if (typeof parsed.title === 'string' && parsed.title.trim()) context.title = parsed.title;
    return context.text != null || context.headings || context.wordBank ? context : null;
}

/** task_items.data для WORD_FORMATION: слово-база + пояснение. */
export function parseWordFormationContent(json: string | null): WordFormationContentDto | null {
    return parseJsonObject(json) as WordFormationContentDto | null;
}

/** task_items.data для GAP_FILL: подсказка-опции + пояснение. */
export function parseGapFillContent(json: string | null): GapFillContentDto | null {
    return parseJsonObject(json) as GapFillContentDto | null;
}

/** task_items.data для MATCHING: текст утверждения + эталон (буква варианта) + пояснение. */
export function parseMatchingData(json: string | null): MatchingDataDto | null {
    return parseJsonObject(json) as MatchingDataDto | null;
}

/** Пояснение к пункту (data.explanation) — есть у всех механик, необязательное. */
export function parseExplanation(json: string | null): string | null {
    const data = parseJsonObject(json);
    return typeof data?.explanation === 'string' && data.explanation.trim() ? data.explanation : null;
}

function parseJsonObject(json: string | null): Record<string, unknown> | null {
    if (!json || !json.trim()) return null;
    try {
        const parsed: unknown = JSON.parse(json);
        return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : null;
    } catch {
        return null;
    }
}
