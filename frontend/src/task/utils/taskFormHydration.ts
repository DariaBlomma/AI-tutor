import type { CreateTaskFormState } from '@/task/hooks/useCreateTask';
import type { ExamType, TaskItemDraft, TaskMechanics, TaskResponseDto } from '@/task/types';
import { TFNS_ANSWERS } from '@/task/data';
import { buildMatchingAnswers, buildMatchingStatements } from './examFormat';
import { parseGapFillContent, parseMatchingData, parseTaskContext, parseWordFormationContent } from './parseTaskContent';

let hydratedItemId = -1; // отдельные id для предзаполненных пунктов (новые карточки используют nextItemId >= 1)

// Пункт детальной карточки (TaskItemResponse) -> карточка конструктора (TaskItemDraft):
// поля механики разбираются из data-JSON, остальное берётся из колонок пункта как есть.
function itemResponseToDraft(mechanics: TaskMechanics, item: TaskResponseDto['items'][number]): TaskItemDraft {
    const draft: TaskItemDraft = {
        id: hydratedItemId--,
        prompt: item.prompt ?? '',
        answer: item.correctAnswer ?? '',
        base: '',
        options: '',
        explanation: '',
    };

    switch (mechanics) {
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

/**
 * Детальная карточка задания -> состояние конструктора для режима редактирования.
 * Механика (itemType) берётся из первого пункта: смешанных по механике заданий бэк не создаёт
 * (на форме тип выбирается один раз до конструктора пунктов).
 * Matching редактируется строками (утверждения + ответы «1A 2B …»), поэтому его пункты
 * собираются из data в текстовые поля формы, а не в карточки.
 */
export function taskToFormState(task: TaskResponseDto): CreateTaskFormState {
    const context = parseTaskContext(task.context);
    const sortedItems = [...task.items].sort((a, b) => a.position - b.position);

    const mechanics = task.mechanics ?? 'WORD_FORMATION';
    const isAudio = context?.type === 'AUDIO';
    const isMatching = mechanics === 'MATCHING';
    const examType: ExamType = task.examType && task.examType !== 'NONE' ? task.examType : 'NONE';

    const matchingData = isMatching ? sortedItems.map((item) => parseMatchingData(item.data)) : [];

    return {
        name: task.name ?? '',
        instruction: task.instruction ?? '',
        topicIds: task.topics.map((t) => t.id),
        grammarTypeIds: task.taskTypes.map((t) => t.id),
        mechanics,
        levels: task.levels ?? [],
        examType,
        examMechanicId: task.examMechanicId ?? null,
        isPrimary: task.isPrimary ?? true,
        parentTaskId: task.parentTaskId ?? null,
        materialTitle: !isAudio ? (context?.title ?? '') : '',
        materialText: context?.type === 'TEXT' ? (context.text ?? '') : '',
        // У старых данных аудио лежит в context.url, у новых — в context.audioUrl.
        audioUrl: isAudio ? (context?.url ?? '') : '',
        transcript: isAudio ? (context?.transcript ?? '') : '',
        matchingStatements: isMatching ? buildMatchingStatements(matchingData.map((d) => d?.text ?? '')) : '',
        matchingAnswers: isMatching ? buildMatchingAnswers(matchingData.map((d) => d?.correctAnswer ?? '')) : '',
        items: isMatching ? [] : sortedItems.map((item) => itemResponseToDraft(mechanics, item)),
        courseIds: task.courseIds ?? [],
    };
}
