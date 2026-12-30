import { validateLessonContent } from '@/lesson/utils/lesson-content-validation';
import { GapKind, TenseAspect, TenseAxis } from '@/grammar/types';
import type { LessonGapTextSection, LessonSection, LessonTensesTableSection } from '@/lesson/types';
import { LessonSectionType } from '@/lesson/types';
import { fakeGapTextSection, fakeTensesTableSection } from '@/__tests__/fakeData';

const gapText = fakeGapTextSection as LessonGapTextSection;
const tensesTable = fakeTensesTableSection as LessonTensesTableSection;

describe('validateLessonContent', () => {
    it('accepts valid sections and empty list', () => {
        expect(validateLessonContent([])).toBeNull();
        expect(validateLessonContent([fakeGapTextSection, fakeTensesTableSection])).toBeNull();
    });

    it('rejects empty questions and blank question text', () => {
        const empty: LessonSection = { type: LessonSectionType.WARM_UP, questions: [] };
        expect(validateLessonContent([empty])).toContain('хотя бы один вопрос');

        const blank: LessonSection = {
            type: LessonSectionType.OPEN_QUESTIONS,
            questions: [{ question: ' ' }],
        };
        expect(validateLessonContent([blank])).toContain('заполните текст');
    });

    it('rejects word bank without words and requires it before lexical gaps', () => {
        const bank: LessonSection = { type: LessonSectionType.WORD_BANK, instruction: 'x', entries: [] };
        expect(validateLessonContent([bank])).toContain('хотя бы одно слово');

        const lexicalGap: LessonSection = {
            type: LessonSectionType.GAP_TEXT,
            textInstruction: 'Fill',
            paragraphs: ['They {[g1]} gifts.'],
            gaps: [{ id: 'g1', kind: GapKind.BANK, answers: ['exchange'] }],
        };
        expect(validateLessonContent([lexicalGap])).toContain('Банк слов');

        const bankBefore: LessonSection = {
            type: LessonSectionType.WORD_BANK,
            instruction: 'Study',
            entries: [{ word: 'exchange' }],
        };
        expect(validateLessonContent([bankBefore, lexicalGap])).toBeNull();
    });

    it('rejects gap text with unused, undefined and duplicate gaps', () => {
        const unused: LessonSection = {
            type: LessonSectionType.GAP_TEXT,
            textInstruction: 'Fill',
            paragraphs: ['No gaps here.'],
            gaps: gapText.gaps,
        };
        expect(validateLessonContent([unused])).toContain('нет ни одного маркера');

        const unknown: LessonSection = {
            ...gapText,
            paragraphs: ['Text with {[nope]} marker.'],
        };
        expect(validateLessonContent([unknown])).toContain('не описан');

        const duplicated: LessonSection = {
            ...gapText,
            gaps: [{ ...gapText.gaps[0] }, { ...gapText.gaps[0] }],
        };
        expect(validateLessonContent([duplicated])).toContain('дублирующийся id пропуска');
    });

    it('rejects true/false sections with answer mismatch', () => {
        const broken: LessonSection = {
            type: LessonSectionType.TRUE_FALSE,
            instruction: 'Drag',
            statements: [{ id: 's1', text: 'A' }, { id: 's2', text: 'B' }],
            answers: { s1: { isTrue: true } },
        };
        expect(validateLessonContent([broken])).toContain('по ответу на каждое утверждение');

        const unknown: LessonSection = {
            type: LessonSectionType.TRUE_FALSE,
            instruction: 'Drag',
            statements: [{ id: 's1', text: 'A' }],
            answers: { s9: { isTrue: true } },
        };
        expect(validateLessonContent([unknown])).toContain('s1');
    });

    it('rejects tenses table with incomplete grid', () => {
        const broken: LessonSection = {
            ...tensesTable,
            cells: tensesTable.cells.slice(0, 11),
        };
        expect(validateLessonContent([broken])).toContain('12 ячеек');
    });

    it('rejects tenses table answer on non-droppable cell', () => {
        const cells = tensesTable.cells.map((cell) =>
            cell.axis === TenseAxis.PRESENT && cell.aspect === TenseAspect.SIMPLE
                ? { ...cell, droppable: false }
                : cell,
        );
        const broken: LessonSection = { ...tensesTable, cells };
        expect(validateLessonContent([broken])).toContain('не принимает ответы');
    });

    it('rejects empty tasks section and unresolved theory', () => {
        expect(validateLessonContent([{ type: LessonSectionType.TASKS, taskIds: [] }]))
            .toContain('хотя бы одно задание');

        const theory: LessonSection = {
            type: LessonSectionType.THEORY,
            grammarTypeIds: [],
            items: [],
        };
        expect(validateLessonContent([theory])).toContain('выберите хотя бы один грамматический тип');

        const empty: LessonSection = {
            type: LessonSectionType.THEORY,
            grammarTypeIds: [1],
            items: [],
        };
        expect(validateLessonContent([empty])).toContain('хотя бы один блок теории');

        const withImage: LessonSection = {
            type: LessonSectionType.THEORY,
            grammarTypeIds: [1],
            items: [{ theoryId: 3, theoryText: '', theoryImages: ['/image/files/abc'] }],
        };
        expect(validateLessonContent([withImage])).toBeNull();
    });

    it('reports the first error among many sections', () => {
        const first: LessonSection = { type: LessonSectionType.WARM_UP, questions: [] };
        const second: LessonSection = { type: LessonSectionType.TASKS, taskIds: [] };
        expect(validateLessonContent([first, second])).toContain('WARM_UP');
    });
});
