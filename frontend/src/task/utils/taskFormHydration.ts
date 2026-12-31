import type { CreateTaskFormState, ExamType, GapFillHintsMode, TaskItemDraft, TaskMechanic, TaskResponseDto, TaskSourceSelectValue } from '@/task/types';
import { TASK_SOURCE_CUSTOM, TaskSource } from '@/task/types';
import { TFNS_ANSWERS } from '@/task/data';
import { buildMatchingAnswers, buildMatchingStatements, isManualTextMechanic } from './examFormat.ts';
import { buildGapFillNumberedText } from './gap-fill-utils.ts';
import { parseGapFillContent, parseMatchingData, parseTaskContext, parseWordFormationContent } from './parseTaskContent.ts';
import { createEmptyItem } from './taskItem.ts';

let hydratedItemId = -1; // отдельные id для предзаполненных пунктов (новые карточки используют nextItemId >= 1)

// Пункт детальной карточки (TaskItemResponse) -> карточка конструктора (TaskItemDraft):
// поля механики разбираются из data-JSON, остальное берётся из колонок пункта как есть.
function itemResponseToDraft(mechanic: TaskMechanic, item: TaskResponseDto['items'][number]): TaskItemDraft {
    const draft: TaskItemDraft = {
        id: hydratedItemId--,
        prompt: item.prompt ?? '',
        answer: item.correctAnswer ?? '',
        base: '',
        options: '',
        explanation: '',
    };

    switch (mechanic) {
        case 'WORD_FORMATION': {
            const data = parseWordFormationContent(item.data);
            draft.base = data?.base ?? '';
            draft.explanation = data?.explanation ?? '';
            break;
        }
        case 'GAP_FILL': {
            const data = parseGapFillContent(item.data);
            draft.options = (data?.options ?? []).join(', ');
            draft.explanation = data?.explanation ?? '';
            break;
        }
        case 'TFNS': {
            const data = parseWordFormationContent(item.data); // explanation — общее поле контента
            draft.explanation = data?.explanation ?? '';
            // Чипы ответа сверяются с каноническими значениями enum (бэк хранит upper-case).
            const answer = (item.correctAnswer ?? '').toUpperCase();
            draft.answer = TFNS_ANSWERS.includes(answer as (typeof TFNS_ANSWERS)[number]) ? answer : '';
            break;
        }
    }

    return draft;
}

/** Пустая форма создания: обычное задание (examType=NONE) с одним пунктом WORD_FORMATION. */
export function createEmptyTaskForm(): CreateTaskFormState {
    return {
        name: '',
        instruction: '',
        topicIds: [],
        grammarTypeIds: [],
        mechanic: 'WORD_FORMATION',
        levels: [],
        examType: 'NONE',
        examMechanicId: null,
        isPrimary: true,
        parentTaskId: null,
        // Источник по умолчанию — «Наш сайт» (дефолт бэка: NOT NULL DEFAULT 'OUR_SITE').
        source: TaskSource.OUR_SITE,
        sourceName: '',
        sourceUrl: '',
        materialTitle: '',
        materialText: '',
        audioUrl: '',
        transcript: '',
        matchingStatements: '',
        matchingAnswers: '',
        speakingQuestions: '',
        monologueDescription: '',
        monologueImageUrls: [],
        manualText: '',
        essayTableDescription: '',
        essayChartDescription: '',
        essayImageUrls: [],
        gapFillMode: 'word_bank',
        gapFillSentences: '',
        gapFillAnswers: '',
        gapFillWordBank: '',
        gapFillExplanations: '',
        items: [createEmptyItem()],
        courseIds: [],
    };
}

/**
 * Детальная карточка задания -> состояние конструктора для режима редактирования.
 * Механика задания берётся из task.mechanic: смешанных по механике заданий бэк не создаёт
 * (на форме тип выбирается один раз до конструктора пунктов).
 * Matching редактируется строками (утверждения + ответы «1A 2B …»), поэтому его пункты
 * собираются из data в текстовые поля формы, а не в карточки.
 */
export function taskToFormState(task: TaskResponseDto): CreateTaskFormState {
    const context = parseTaskContext(task.context);
    const sortedItems = [...task.items].sort((a, b) => a.position - b.position);

    const mechanic = task.mechanic ?? 'WORD_FORMATION';
    const isAudio = context?.type === 'AUDIO';
    const isMatching = mechanic === 'MATCHING';
    // Устный «Диалог-расспрос»: пункты-вопросы редактируются одной textarea (по одному на строку).
    const isSpeakingQuestions = mechanic === 'SPEAKING_QUESTIONS';
    const examType: ExamType = task.examType && task.examType !== 'NONE' ? task.examType : 'NONE';
    // Обычный gap fill: пункты редактируются textarea (предложения/ответы/пояснения) + банк слов.
    const isGapFill = mechanic === 'GAP_FILL' && examType === 'NONE';

    const matchingData = isMatching ? sortedItems.map((item) => parseMatchingData(item.data)) : [];
    const speakingPrompts = isSpeakingQuestions ? sortedItems.map((item) => item.prompt ?? '') : [];

    // Gap fill: режим распознаётся по данным — есть подсказки в скобках в prompt'ах
    // (или банка нет) → «слово в скобках»; есть context.wordBank → «банк слов».
    const gapFillPrompts = isGapFill ? sortedItems.map((item) => item.prompt ?? '') : [];
    const hasHintsInText = gapFillPrompts.some((prompt) => /\([^()]*\)/.test(prompt));
    const gapFillMode: GapFillHintsMode = hasHintsInText || !context?.wordBank?.length ? 'hints_in_text' : 'word_bank';
    const gapFillExplanations = isGapFill
        ? sortedItems.map((item) => parseGapFillContent(item.data)?.explanation ?? '')
        : [];

    // Источник: код фиксированного варианта или имя «своего» (у старых заданий source пуст —
    // бэкенд-дефолт OUR_SITE добавляет миграция 044, в ответах всегда есть код).
    const isFixedSource = (Object.values(TaskSource) as string[]).includes(task.source ?? '');
    const source: TaskSourceSelectValue = isFixedSource
        ? (task.source as TaskSource)
        : task.source
            ? TASK_SOURCE_CUSTOM // «свой вариант»: имя сохранено в source
            : TaskSource.OUR_SITE;

    return {
        name: task.name ?? '',
        instruction: task.instruction ?? '',
        topicIds: task.topics.map((t) => t.id),
        grammarTypeIds: task.taskTypes.map((t) => t.id),
        mechanic,
        levels: task.levels ?? [],
        examType,
        examMechanicId: task.examMechanicId ?? null,
        isPrimary: task.isPrimary ?? true,
        parentTaskId: task.parentTaskId ?? null,
        source,
        sourceName: source === TASK_SOURCE_CUSTOM ? (task.source ?? '') : '',
        sourceUrl: task.sourceUrl ?? '',
        materialTitle: !isAudio ? (context?.title ?? '') : '',
        materialText: context?.type === 'TEXT' ? (context.text ?? '') : '',
        // У старых данных аудио лежит в context.url, у новых — в context.audioUrl
        // (внешняя ссылка или файл, загруженный на сервер: /audio/files/{publicId}).
        audioUrl: isAudio ? (context?.url ?? '') : '',
        transcript: isAudio ? (context?.transcript ?? '') : '',
        matchingStatements: isMatching ? buildMatchingStatements(matchingData.map((d) => d?.text ?? '')) : '',
        matchingAnswers: isMatching ? buildMatchingAnswers(matchingData.map((d) => d?.correctAnswer ?? '')) : '',
        // Тот же формат «нумерованные строки», что и у утверждений matching: сборка обратно в пункты
        // идёт тем же парсером строк (нумерация отбрасывается).
        speakingQuestions: isSpeakingQuestions ? buildMatchingStatements(speakingPrompts) : '',
        // Устный «Монолог»: описание (rich-текст) + картинки (у ЕГЭ ровно 2, у ОГЭ нет).
        monologueDescription: mechanic === 'SPEAKING_MONOLOGUE' ? (context?.description ?? '') : '',
        monologueImageUrls: mechanic === 'SPEAKING_MONOLOGUE' ? (context?.imageUrls ?? []) : [],
        // Чтение вслух и личное письмо: текст задания — обычный textarea (не rich).
        manualText: isManualTextMechanic(mechanic) ? (context?.description ?? '') : '',
        // Эссе: два варианта (таблица/график) — описания + картинки [таблица, график].
        essayTableDescription: mechanic === 'ESSAY' ? (context?.tableDescription ?? '') : '',
        essayChartDescription: mechanic === 'ESSAY' ? (context?.chartDescription ?? '') : '',
        essayImageUrls: mechanic === 'ESSAY' ? (context?.imageUrls ?? []) : [],
        gapFillMode,
        gapFillSentences: isGapFill ? buildGapFillNumberedText(gapFillPrompts) : '',
        gapFillAnswers: isGapFill ? buildGapFillNumberedText(sortedItems.map((item) => item.correctAnswer ?? '')) : '',
        gapFillWordBank: isGapFill && gapFillMode === 'word_bank' ? (context?.wordBank ?? []).join(', ') : '',
        gapFillExplanations: isGapFill ? buildGapFillNumberedText(gapFillExplanations) : '',
        items: isMatching || isSpeakingQuestions || isGapFill ? [] : sortedItems.map((item) => itemResponseToDraft(mechanic, item)),
        courseIds: task.courseIds ?? [],
    };
}
