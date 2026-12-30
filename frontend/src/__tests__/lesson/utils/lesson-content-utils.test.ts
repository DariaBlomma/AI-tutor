import {
    changeSectionType,
    findPrecedingWordBank,
    moveSectionDown,
    moveSectionUp,
    parseLessonContent,
    resolveTensesTableHighlight,
} from '@/lesson/utils/lesson-content-utils';
import type { LessonSection, LessonTensesTableSection, LessonWordBankSection } from '@/lesson/types';
import { LessonSectionType, LessonStyle } from '@/lesson/types';
import {
    fakeGapTextSection,
    fakeLessonContentDocument,
    fakeTensesTableSection,
} from '@/__tests__/fakeData';

const tensesTable = fakeTensesTableSection as LessonTensesTableSection;

describe('parseLessonContent', () => {
    const document = fakeLessonContentDocument([fakeGapTextSection]);

    it('parses a valid content JSON string', () => {
        expect(parseLessonContent(JSON.stringify(document))).toStrictEqual(document);
    });

    it('returns null for empty content', () => {
        expect(parseLessonContent(null)).toBeNull();
        expect(parseLessonContent('')).toBeNull();
    });

    it('returns null for malformed JSON', () => {
        expect(parseLessonContent('{not json')).toBeNull();
    });

    it('returns null for wrong document version', () => {
        expect(parseLessonContent('{"version":2,"sections":[]}')).toBeNull();
    });
});

describe('findPrecedingWordBank', () => {
    const firstBank: LessonWordBankSection = {
        type: LessonSectionType.WORD_BANK,
        instruction: 'Study the words',
        entries: [{ word: 'exchange' }],
    };
    const secondBank: LessonWordBankSection = { ...firstBank, instruction: 'Second bank' };
    const firstGap: LessonSection = { ...fakeGapTextSection };
    const secondGap: LessonSection = { ...fakeGapTextSection };

    it('returns the nearest preceding word bank', () => {
        const sections = [firstBank, firstGap, secondBank, secondGap];
        expect(findPrecedingWordBank(sections, 1)?.instruction).toBe('Study the words');
        expect(findPrecedingWordBank(sections, 3)?.instruction).toBe('Second bank');
    });

    it('returns null when no word bank precedes the gap text', () => {
        expect(findPrecedingWordBank([firstGap], 0)).toBeNull();
    });
});

describe('resolveTensesTableHighlight', () => {
    it('returns axis highlight when all highlighted cells share one axis', () => {
        const cells = tensesTable.cells.filter((cell) => cell.axis === 'PRESENT');
        expect(resolveTensesTableHighlight(cells)).toStrictEqual({ kind: 'axis', axis: 'PRESENT' });
    });

    it('returns cell highlight for a single highlighted cell', () => {
        const single = [{ ...tensesTable.cells[0], highlighted: true }];
        expect(resolveTensesTableHighlight(single)).toStrictEqual({
            kind: 'cell',
            axis: single[0].axis,
            aspect: single[0].aspect,
        });
    });

    it('returns undefined without highlighted cells', () => {
        expect(resolveTensesTableHighlight([])).toBeUndefined();
    });

    it('returns undefined when highlighted cells span several axes', () => {
        const mixed = [
            { ...tensesTable.cells[0], highlighted: true },
            { ...tensesTable.cells[4] },
        ];
        expect(resolveTensesTableHighlight(mixed)).toBeUndefined();
    });
});

describe('changeSectionType', () => {
    it('keeps questions between WARM_UP and OPEN_QUESTIONS', () => {
        const warmUp: LessonSection = {
            type: LessonSectionType.WARM_UP,
            title: 'Warm-up',
            questions: [{ question: 'Do you celebrate New Year?' }],
        };

        expect(changeSectionType(warmUp, LessonSectionType.OPEN_QUESTIONS)).toStrictEqual({
            type: LessonSectionType.OPEN_QUESTIONS,
            title: 'Warm-up',
            questions: warmUp.questions,
        });
    });

    it('resets payload for a different shape but keeps the title', () => {
        const section: LessonSection = {
            type: LessonSectionType.WORD_BANK,
            title: 'Words',
            instruction: 'Study',
            entries: [{ word: 'exchange' }],
        };

        const next = changeSectionType(section, LessonSectionType.TRUE_FALSE) as {
            title?: string;
            statements: { id: string; text: string }[];
        };

        expect(next.title).toBe('Words');
        expect(next.statements).toStrictEqual([{ id: 's1', text: '' }]);
    });

    it('returns the same section when type is unchanged', () => {
        const section: LessonSection = { type: LessonSectionType.TASKS, taskIds: [1] };
        expect(changeSectionType(section, LessonSectionType.TASKS)).toBe(section);
    });
});

describe('moveSectionUp / moveSectionDown', () => {
    const items = ['a', 'b', 'c'];

    it('moves an item up and down', () => {
        expect(moveSectionUp(items, 2)).toStrictEqual(['a', 'c', 'b']);
        expect(moveSectionDown(items, 0)).toStrictEqual(['b', 'a', 'c']);
    });

    it('keeps boundaries unchanged', () => {
        expect(moveSectionUp(items, 0)).toStrictEqual(items);
        expect(moveSectionDown(items, 2)).toStrictEqual(items);
    });
});

describe('LessonStyle enum mirror', () => {
    it('mirrors backend enum values', () => {
        expect(LessonStyle.CASUAL).toBe('CASUAL');
        expect(LessonStyle.NEW_YEAR).toBe('NEW_YEAR');
    });
});
