import type {
    GapFillContentDto,
    MatchingContentDto,
    TaskContextDto,
    TaskCreateRequestDto,
    TaskItemDraft,
    TaskItemRequestDto,
    TfnsContentDto,
    WordFormationContentDto,
} from '@/task/types';
import { needsText } from './validateTaskForm';
import { buildAudioContext } from './examFormat';
import type { CreateTaskFormState, TaskExamContext } from '@/task/hooks/useCreateTask';

const blank = (value: string): boolean => value.trim().length === 0;
const orNull = (value: string): string | null => (blank(value) ? null : value.trim());

// content отправляется только если хотя бы одно поле заполнено —
// пустой объект бэк отвергает (неизвестных полей нет, но base обязателен).
function buildItemContent(item: TaskItemDraft): string | null {
    let content: Record<string, unknown> | WordFormationContentDto | GapFillContentDto | TfnsContentDto | MatchingContentDto | null = null;

    switch (item.itemType) {
        case 'WORD_FORMATION': {
            const dto: WordFormationContentDto = {};
            if (!blank(item.base)) dto.base = item.base.trim();
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            content = dto;
            break;
        }
        case 'GAP_FILL': {
            const dto: GapFillContentDto = {};
            const options = item.options
                .split(',')
                .map((option) => option.trim())
                .filter(Boolean);
            if (options.length) dto.options = options;
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            content = dto;
            break;
        }
        case 'TFNS': {
            const dto: TfnsContentDto = {};
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            content = dto;
            break;
        }
        case 'MATCHING': {
            const dto: MatchingContentDto = {};
            if (!blank(item.leftLabel)) dto.left_label = item.leftLabel.trim();
            if (!blank(item.rightLabel)) dto.right_label = item.rightLabel.trim();
            if (!blank(item.explanation)) dto.explanation = item.explanation.trim();
            content = dto;
            break;
        }
        default:
            break;
    }

    const hasValue = content !== null && Object.values(content as Record<string, unknown>).some((v) => v !== undefined);
    return hasValue ? JSON.stringify(content) : null;
}

function buildItemRequest(item: TaskItemDraft): TaskItemRequestDto {
    // MATCHING: prompt не используется в UI (пары в content), но колонка prompt NOT NULL — шлём ''.
    if (item.itemType === 'MATCHING') {
        return {
            itemType: item.itemType,
            prompt: '',
            correctAnswer: null,
            content: buildItemContent(item),
        };
    }
    return {
        itemType: item.itemType,
        prompt: orNull(item.prompt),
        // TFNS: канонический вид TRUE / FALSE / NOT STATED (валидатор бэка приводит к upper).
        correctAnswer: item.itemType === 'TFNS' ? (item.answer.toUpperCase() || null) : orNull(item.answer),
        content: buildItemContent(item),
    };
}

/**
 * Сборка TaskCreateRequest из состояния конструктора.
 * Текст-материал (context) сериализуется по механике:
 * - аудирование (pairs_input/sequence_input) — context { type:AUDIO, url };
 * - чтение (per_item TFNS) — context { type:TEXT, text };
 * - грамматика/словообразование — без материала.
 * Для экзамен-заданий ответы пакуются в items по правилам формата.
 */
export function buildTaskPayload(form: CreateTaskFormState, exam: TaskExamContext): TaskCreateRequestDto {
    const mechanic = exam.mechanic;
    const rules = exam.rules;
    let context: string | null = null;
    let items: TaskItemRequestDto[];

    if (mechanic && rules && rules.layout === 'pairs_input') {
        context = buildAudioContext(form.audioUrl, form.examStatements);
        items = [
            {
                itemType: mechanic.baseItemType ?? 'MATCHING',
                // prompt NOT NULL в БД; для pairs не используется — шлём ''.
                prompt: '',
                correctAnswer: orNull(form.pairsAnswer),
                content: null,
            },
        ];
    } else if (mechanic && rules && rules.layout === 'sequence_input') {
        context = buildAudioContext(form.audioUrl);
        items = [
            {
                itemType: mechanic.baseItemType ?? 'CHOICE_SEQUENCE',
                // prompt NOT NULL в БД; для sequence не используется — шлём ''.
                prompt: '',
                correctAnswer: orNull(form.sequenceAnswer),
                content: null,
            },
        ];
    } else {
        // per_item (экзамен) или обычное задание — по механике пункта.
        if (needsText(form.itemType)) {
            const dto: TaskContextDto = { type: 'TEXT', text: form.materialText.trim() };
            if (!blank(form.materialTitle)) dto.title = form.materialTitle.trim();
            context = JSON.stringify(dto);
        }
        items = form.items.map(buildItemRequest);
    }

    return {
        // Название необязательное: пустая строка -> null (бэк допускает tasks.name = NULL).
        name: orNull(form.name),
        // Инструкция необязательна и не зависит от типа задания (миграция 018).
        instruction: orNull(form.instruction),
        context,
        levels: form.levels,
        // Обычное задание отправляем как null (бэк трактует null как NONE).
        examType: form.examType === 'NONE' ? null : form.examType,
        examMechanicId: mechanic ? mechanic.id : null,
        isPrimary: form.isPrimary,
        parentTaskId: form.parentTaskId,
        items,
        topicIds: form.topicIds,
        // Имя поля DTO бэкенда (TaskCreateRequest.taskTypeIds) не меняем — только фронтенд-именование.
        taskTypeIds: form.grammarTypeIds,
        courseIds: form.courseIds?.length ? form.courseIds : undefined,
    };
}
