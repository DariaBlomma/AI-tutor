// Утилиты контента урока (lessons.content): подписи секций для конструктора,
// дефолтные заголовки для рендерера, парс/сборка JSON-документа, поиск банка слов
// перед gap-текстом и подсветка таблицы времён из флагов ячеек.

import type { TensesTableHighlight } from '@/grammar/types';
import { GapKind, TenseAspect, TenseAxis } from '@/grammar/types';
import { TENSE_ASPECTS, TENSE_AXES } from '@/grammar/data';
import type {
    LessonContentDocument,
    LessonQuestionsSection,
    LessonSection,
    LessonTenseCellConfig,
    LessonWordBankSection,
} from '@/lesson/types';
import { LessonSectionType, LessonStyle } from '@/lesson/types';

/** Число аспектов в оси таблицы времён — для распознавания подсвеченного столбца. */
const TENSE_ASPECTS_COUNT = Object.values(TenseAspect).length;

/** Подписи типов секций в конструкторе урока (UI учителя — на русском). */
export const LESSON_SECTION_TYPE_LABELS: Record<LessonSectionType, string> = {
    [LessonSectionType.WARM_UP]: 'Warm-up',
    [LessonSectionType.WORD_BANK]: 'Банк слов',
    [LessonSectionType.VOCAB_MATCHING]: 'Concept Check',
    [LessonSectionType.GAP_TEXT]: 'Текст с пропусками',
    [LessonSectionType.ILLUSTRATION]: 'Иллюстрация',
    [LessonSectionType.AUDIO]: 'Аудио',
    [LessonSectionType.TRUE_FALSE]: 'True/False',
    [LessonSectionType.OPEN_QUESTIONS]: 'Открытые вопросы',
    [LessonSectionType.SPEAKING_TASK]: 'Speaking Task',
    [LessonSectionType.THEORY]: 'Теория',
    [LessonSectionType.TENSES_TABLE]: 'Таблица времён',
    [LessonSectionType.TASKS]: 'Задания из банка',
};

/** Подписи стиля оформления урока (зеркало Java-enum LessonStyle). */
export const LESSON_STYLE_LABELS: Record<LessonStyle, string> = {
    [LessonStyle.CASUAL]: 'Обычный',
    [LessonStyle.NEW_YEAR]: 'Новогодний',
};

/**
 * Дефолтные заголовки секций у рендерера: тексты уроков — на английском
 * (правило «в английских уроках нет русского UI»); заголовок секции из контента
 * перекрывает дефолт.
 */
export const DEFAULT_SECTION_TITLES: Record<LessonSectionType, string> = {
    [LessonSectionType.WARM_UP]: 'Warm-up',
    [LessonSectionType.WORD_BANK]: 'Word Bank',
    [LessonSectionType.VOCAB_MATCHING]: 'Concept Check: Match the Situation',
    [LessonSectionType.GAP_TEXT]: 'Reading',
    [LessonSectionType.ILLUSTRATION]: 'Illustration',
    [LessonSectionType.AUDIO]: 'Listening',
    [LessonSectionType.TRUE_FALSE]: 'True or False',
    [LessonSectionType.OPEN_QUESTIONS]: 'Open questions',
    [LessonSectionType.SPEAKING_TASK]: 'Speaking',
    [LessonSectionType.THEORY]: 'Theory',
    [LessonSectionType.TENSES_TABLE]: 'Grammar: All Tenses',
    [LessonSectionType.TASKS]: 'Practice',
};

/** Парс контента урока из JSON-строки; null — контент не собран или битый. */
export function parseLessonContent(content: string | null): LessonContentDocument | null {
    if (!content) {
        return null;
    }
    let parsed: unknown;
    try {
        parsed = JSON.parse(content);
    } catch {
        return null;
    }
    if (
        typeof parsed !== 'object'
        || parsed === null
        || (parsed as LessonContentDocument).version !== 1
        || !Array.isArray((parsed as LessonContentDocument).sections)
    ) {
        return null;
    }
    return parsed as LessonContentDocument;
}

/** Сборка JSON-строки контента урока из списка секций. */
export function buildLessonContentJson(sections: LessonSection[]): string {
    const document: LessonContentDocument = { version: 1, sections };
    return JSON.stringify(document);
}

/**
 * Банк слов, действующий на gap-текст с индексом gapTextIndex: ближайшая секция WORD_BANK
 * перед ним (порядок секций определяет принадлежность банка).
 */
export function findPrecedingWordBank(
    sections: LessonSection[],
    gapTextIndex: number,
): LessonWordBankSection | null {
    for (let i = gapTextIndex - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (section.type === LessonSectionType.WORD_BANK) {
            return section;
        }
    }
    return null;
}

/**
 * Подсветка таблицы времён из флагов ячеек: столбец целиком подсвечен (все аспекты оси) —
 * подсветка столбца; ровно одна подсвеченная ячейка — подсветка ячейки; иначе подсветки нет
 * (компонент GrammarTensesTable поддерживает только эти два случая).
 */
export function resolveTensesTableHighlight(
    cells: LessonTenseCellConfig[],
): TensesTableHighlight | undefined {
    const highlighted = cells.filter((cell) => cell.highlighted);
    if (highlighted.length === 0) {
        return undefined;
    }
    const firstAxis = highlighted[0].axis;
    const axisCells = cells.filter((cell) => cell.axis === firstAxis);
    const axisFullyHighlighted = axisCells.length === TENSE_ASPECTS_COUNT
        && axisCells.every((cell) => cell.highlighted);
    if (axisFullyHighlighted) {
        return { kind: 'axis', axis: firstAxis };
    }
    if (highlighted.length === 1) {
        const { axis, aspect } = highlighted[0];
        return { kind: 'cell', axis, aspect };
    }
    return undefined;
}

/** Выталкивает элемент массива на позицию ниже (сосед свапается); возвращает новый массив. */
export function moveSectionDown<T>(items: T[], index: number): T[] {
    if (index < 0 || index >= items.length - 1) {
        return items;
    }
    const next = [...items];
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    return next;
}

/** Поднимает элемент массива на позицию выше; возвращает новый массив. */
export function moveSectionUp<T>(items: T[], index: number): T[] {
    if (index <= 0) {
        return items;
    }
    const next = [...items];
    [next[index], next[index - 1]] = [next[index - 1], next[index]];
    return next;
}

/** Стабильный id сущности секции для рендера (content-сущности без id): префикс + позиция. */
export function sectionItemId(prefix: string, index: number): string {
    return `${prefix}${index + 1}`;
}

/**
 * Смена типа секции при редактировании: общее (title) сохраняется; WARM_UP ↔
 * OPEN_QUESTIONS переносят вопросы; прочие типы получают заготовку нового типа.
 */
export function changeSectionType(section: LessonSection, newType: LessonSectionType): LessonSection {
    if (section.type === newType) {
        return section;
    }
    const isQuestionsType = (type: LessonSectionType): boolean =>
        type === LessonSectionType.WARM_UP || type === LessonSectionType.OPEN_QUESTIONS;
    if (isQuestionsType(section.type) && isQuestionsType(newType)) {
        return {
            type: newType as LessonQuestionsSection['type'],
            title: section.title,
            questions: (section as LessonQuestionsSection).questions,
        };
    }
    const next = createEmptySection(newType);
    return section.title ? { ...next, title: section.title } : next;
}

/**
 * Пустая секция заданного типа для добавления в конструктор: с одной записью-заготовкой
 * (вопрос/слово/пропуск), чтобы редактор сразу показывал строку для заполнения.
 */
export function createEmptySection(type: LessonSectionType): LessonSection {
    switch (type) {
        case LessonSectionType.WARM_UP:
        case LessonSectionType.OPEN_QUESTIONS:
            return { type, questions: [{ question: '' }] };
        case LessonSectionType.WORD_BANK:
            return { type, instruction: '', entries: [{ word: '', transcription: '', translation: '' }] };
        case LessonSectionType.VOCAB_MATCHING:
            return {
                type,
                instruction: '',
                situations: [{ label: 'Situation 1', text: '', question: '' }],
                answers: [''],
            };
        case LessonSectionType.GAP_TEXT:
            return {
                type,
                textInstruction: '',
                paragraphs: [''],
                gaps: [{ id: 'g1', kind: GapKind.VERB, answers: [''] }],
            };
        case LessonSectionType.ILLUSTRATION:
            return { type, imageUrl: '', caption: '' };
        case LessonSectionType.AUDIO:
            return { type, audioUrl: '', transcript: [''] };
        case LessonSectionType.TRUE_FALSE:
            return {
                type,
                instruction: '',
                statements: [{ id: 's1', text: '' }],
                answers: { s1: { isTrue: true } },
            };
        case LessonSectionType.SPEAKING_TASK:
            return { type, instruction: '', steps: [{ label: 'Step 1', text: '', hintWords: [] }] };
        case LessonSectionType.THEORY:
            return { type, grammarTypeId: 0, items: [] };
        case LessonSectionType.TENSES_TABLE: {
            const cells: LessonTenseCellConfig[] = [];
            for (const aspect of TENSE_ASPECTS) {
                for (const axis of TENSE_AXES) {
                    cells.push({
                        axis,
                        aspect,
                        // Дефолт: принимает Present (как в уроке 1) с подсветкой-подсказкой.
                        droppable: axis === TenseAxis.PRESENT,
                        highlighted: axis === TenseAxis.PRESENT,
                    });
                }
            }
            return {
                type,
                instruction: '',
                cells,
                sentences: [{ id: 't1', text: '' }],
                answers: { t1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE } },
            };
        }
        case LessonSectionType.TASKS:
            return { type, taskIds: [] };
        default:
            throw new Error(`createEmptySection: неизвестный тип секции ${type}`);
    }
}
