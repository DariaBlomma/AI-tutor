// Фикстуры контента урока для тестов утилит и валидации (полные объекты —
// по правилам тестов: {...fake, override} должен ловить потерю соседних полей).

import { LessonSectionType } from '@/lesson/types';
import type {
    LessonContentDocument,
    LessonSection,
    LessonTensesTableSection,
} from '@/lesson/types';
import { GapKind, TenseAspect, TenseAxis } from '@/grammar/types';

/** Полный gap-текст с грамматическими пропусками. */
export const fakeGapTextSection: LessonSection = {
    type: LessonSectionType.GAP_TEXT,
    textInstruction: 'Fill the gaps with the correct form of the verb.',
    paragraphs: [
        'Last winter my family {[g1]} a big celebration.',
        'We {[g2|use the past form]} the house and {[g3]} presents.',
    ],
    gaps: [
        { id: 'g1', kind: GapKind.VERB, answers: ['had'] },
        { id: 'g2', kind: GapKind.VERB, answers: ['decorated'] },
        { id: 'g3', kind: GapKind.VERB, answers: ['gave', 'exchanged'] },
    ],
};

/** Полная фиксированная сетка таблицы времён: Present — drop-таргет и подсказка. */
export const fakeTensesCells: LessonTensesTableSection['cells'] = [
    { axis: TenseAxis.PAST, aspect: TenseAspect.SIMPLE, droppable: true, highlighted: false },
    { axis: TenseAxis.PAST, aspect: TenseAspect.CONTINUOUS, droppable: true, highlighted: false },
    { axis: TenseAxis.PAST, aspect: TenseAspect.PERFECT, droppable: true, highlighted: false },
    { axis: TenseAxis.PAST, aspect: TenseAspect.PERFECT_CONTINUOUS, droppable: true, highlighted: false },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE, droppable: true, highlighted: true },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.CONTINUOUS, droppable: true, highlighted: true },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT, droppable: true, highlighted: true },
    { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT_CONTINUOUS, droppable: true, highlighted: true },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.SIMPLE, droppable: true, highlighted: false },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.CONTINUOUS, droppable: true, highlighted: false },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.PERFECT, droppable: true, highlighted: false },
    { axis: TenseAxis.FUTURE, aspect: TenseAspect.PERFECT_CONTINUOUS, droppable: true, highlighted: false },
];

/** Полная секция «Таблица времён» с одним предложением. */
export const fakeTensesTableSection: LessonSection = {
    type: LessonSectionType.TENSES_TABLE,
    instruction: 'Drag the sentences into the correct tense.',
    cells: fakeTensesCells,
    sentences: [{ id: 't1', text: 'She <b>writes</b> letters every week.', emphasis: 'writes' }],
    answers: { t1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE } },
};

/** Полный документ контента урока из одной gap-секции. */
export function fakeLessonContentDocument(sections: LessonSection[]): LessonContentDocument {
    return { version: 1, sections };
}
