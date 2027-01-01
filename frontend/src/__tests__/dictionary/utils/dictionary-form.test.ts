import { VocabularyMode, VocabularyScope } from '@/dictionary/types';
import type { DictionaryFormState, DictionaryWordsInput } from '@/dictionary/types';
import {
    buildVocabularyPayload,
    buildWordRowsPayload,
    countVocabularyLines,
    DICTIONARY_FORM_EMPTY_STATE,
    hasDictionaryFormErrors,
    isWordsInputEmpty,
    joinVocabularyColumn,
    parseVocabularyColumns,
    toDictionaryFormState,
    validateDictionaryForm,
    validateDictionaryWordRows,
} from '@/dictionary/utils';
import { fakeVocabularyDetail, fakeVocabularyWords } from '@/__tests__/fakeData';

const columns = (overrides: Partial<DictionaryWordsInput> = {}): DictionaryWordsInput => ({
    wordsText: 'to be fond of\na glass of water',
    transcriptionText: '[biː fɒnd ɒv]\n[ə ɡlɑːs əv ˈwɔː.tə]',
    translationText: 'питать слабость к\nстакан воды',
    ...overrides,
});

const validState = (overrides: Partial<DictionaryFormState> = {}): DictionaryFormState => ({
    ...DICTIONARY_FORM_EMPTY_STATE,
    title: 'Unit 5 - Food & Drinks',
    courseId: '5',
    studentIds: ['7'],
    words: columns(),
    ...overrides,
});

const NO_ERRORS = { title: undefined, courseId: undefined, students: undefined, words: undefined };

describe('countVocabularyLines', () => {
    it('counts non-empty lines and drops trailing blank lines', () => {
        expect(countVocabularyLines('one\n two \n\n\n')).toStrictEqual(2);
    });

    it('keeps inner blank lines in the count', () => {
        expect(countVocabularyLines('one\n\nthree')).toStrictEqual(3);
    });

    it('normalizes windows line endings', () => {
        expect(countVocabularyLines('one\r\ntwo')).toStrictEqual(2);
    });

    it('returns zero for blank text', () => {
        expect(countVocabularyLines('  \n \n')).toStrictEqual(0);
    });
});

describe('isWordsInputEmpty', () => {
    it('is true when all three columns are blank', () => {
        expect(isWordsInputEmpty({ wordsText: ' ', transcriptionText: '\n', translationText: '' }))
            .toStrictEqual(true);
    });

    it('is false when any column has a line', () => {
        expect(isWordsInputEmpty(columns({ wordsText: '', transcriptionText: '' }))).toStrictEqual(false);
    });
});

describe('parseVocabularyColumns', () => {
    it('zips the three columns row by row', () => {
        expect(parseVocabularyColumns(columns())).toStrictEqual({
            rows: [
                { word: 'to be fond of', transcription: '[biː fɒnd ɒv]', translation: 'питать слабость к' },
                { word: 'a glass of water', transcription: '[ə ɡlɑːs əv ˈwɔː.tə]', translation: 'стакан воды' },
            ],
            error: null,
        });
    });

    it('trims lines and ignores trailing blank lines in any column', () => {
        expect(parseVocabularyColumns(columns({
            wordsText: '  to be fond of  \na glass of water\n\n',
            transcriptionText: '[biː fɒnd ɒv]\n[ə ɡlɑːs əv ˈwɔː.tə]\n',
        }))).toStrictEqual({ rows: [
            { word: 'to be fond of', transcription: '[biː fɒnd ɒv]', translation: 'питать слабость к' },
            { word: 'a glass of water', transcription: '[ə ɡlɑːs əv ˈwɔː.tə]', translation: 'стакан воды' },
        ], error: null });
    });

    it('fails with no rows when everything is blank', () => {
        expect(parseVocabularyColumns({ wordsText: '', transcriptionText: '', translationText: '' }))
            .toStrictEqual({ rows: null, error: 'Добавьте хотя бы одну строку' });
    });

    it('fails when the columns have different line counts', () => {
        expect(parseVocabularyColumns(columns({ transcriptionText: '[biː fɒnd ɒv]' })))
            .toStrictEqual({
                rows: null,
                error: 'Число строк не совпадает: слова — 2, транскрипции — 1, переводы — 2',
            });
    });

    it('fails naming the row and the missing cells for an inner blank line', () => {
        expect(parseVocabularyColumns(columns({
            wordsText: 'to be fond of\n\nmake a decision',
            transcriptionText: '[biː fɒnd ɒv]\n[meɪk ə dɪˈsɪʒ.ən]\n[ðeə]',
            translationText: 'питать слабость к\n\nвкусный',
        }))).toStrictEqual({ rows: null, error: 'Строка 2: не заполнено — слово, перевод' });
    });
});

describe('joinVocabularyColumn', () => {
    it('joins one column of the rows with line breaks', () => {
        expect(joinVocabularyColumn(fakeVocabularyWords, 'word')).toStrictEqual('to be fond of\na glass of water');
        expect(joinVocabularyColumn(fakeVocabularyWords, 'translation')).toStrictEqual('питать слабость к\nстакан воды');
    });

    it('returns an empty string for no rows', () => {
        expect(joinVocabularyColumn([], 'word')).toStrictEqual('');
    });
});

describe('toDictionaryFormState', () => {
    it('fills the form from the dictionary, each column joined into its textarea', () => {
        expect(toDictionaryFormState(fakeVocabularyDetail)).toStrictEqual({
            title: 'Pronunciation | 31.12.2026',
            scope: VocabularyScope.INDIVIDUAL,
            mode: VocabularyMode.PRONUNCIATION,
            courseId: '5',
            lessonId: '12',
            studentIds: ['7'],
            words: {
                wordsText: 'to be fond of\na glass of water',
                transcriptionText: '[biː fɒnd ɒv]\n[ə ɡlɑːs əv ˈwɔː.tə]',
                translationText: 'питать слабость к\nстакан воды',
            },
            wordRows: [
                { id: 501, word: 'to be fond of', transcription: '[biː fɒnd ɒv]', translation: 'питать слабость к' },
                { id: 502, word: 'a glass of water', transcription: '[ə ɡlɑːs əv ˈwɔː.tə]', translation: 'стакан воды' },
            ],
        });
    });

    it('leaves lesson and students empty when the dictionary has none', () => {
        const state = toDictionaryFormState({
            ...fakeVocabularyDetail,
            scope: VocabularyScope.SHARED,
            lessonId: null,
            lessonTitle: null,
            students: [],
        });
        expect(state.lessonId).toStrictEqual('');
        expect(state.studentIds).toStrictEqual([]);
    });
});

describe('validateDictionaryWordRows', () => {
    it('passes a fully filled list', () => {
        expect(validateDictionaryWordRows([
            { id: 1, word: 'believe', transcription: '[bɪˈliːv]', translation: 'верить' },
            { id: null, word: 'make up', transcription: '[meɪk ʌp]', translation: 'выдумывать' },
        ])).toBeUndefined();
    });

    it('fails on an empty list', () => {
        expect(validateDictionaryWordRows([])).toBe('Добавьте хотя бы одну строку');
    });

    it('names the row and the missing cells', () => {
        expect(validateDictionaryWordRows([
            { id: 1, word: 'believe', transcription: '[bɪˈliːv]', translation: 'верить' },
            { id: null, word: '  ', transcription: '', translation: 'выдумывать' },
        ])).toBe('Строка 2: не заполнено — слово, транскрипцию');
    });
});

describe('buildWordRowsPayload', () => {
    it('trims fields and keeps ids', () => {
        expect(buildWordRowsPayload([
            { id: 501, word: ' believe ', transcription: ' [bɪˈliːv] ', translation: ' верить ' },
            { id: null, word: 'make up', transcription: '[meɪk ʌp]', translation: 'выдумывать' },
        ])).toStrictEqual([
            { id: 501, word: 'believe', transcription: '[bɪˈliːv]', translation: 'верить' },
            { id: undefined, word: 'make up', transcription: '[meɪk ʌp]', translation: 'выдумывать' },
        ]);
    });
});

describe('validateDictionaryForm', () => {
    it('returns no errors for a valid individual dictionary', () => {
        expect(validateDictionaryForm(validState({ scope: VocabularyScope.INDIVIDUAL }))).toStrictEqual(NO_ERRORS);
    });

    it('requires a non-blank title', () => {
        expect(validateDictionaryForm(validState({ title: '   ' })).title).toStrictEqual('Заполните название словаря');
    });

    it('rejects a title longer than the column allows', () => {
        expect(validateDictionaryForm(validState({ title: 'a'.repeat(301) })).title)
            .toStrictEqual('Название — не длиннее 300 символов');
    });

    it('requires a course', () => {
        expect(validateDictionaryForm(validState({ courseId: '' })).courseId).toStrictEqual('Выберите курс');
    });

    it('requires exactly one student for an individual dictionary', () => {
        expect(validateDictionaryForm(validState({ scope: VocabularyScope.INDIVIDUAL, studentIds: [] })).students)
            .toStrictEqual('Индивидуальный словарь — ровно один ученик');
        expect(validateDictionaryForm(
            validState({ scope: VocabularyScope.INDIVIDUAL, studentIds: ['7', '8'] }),
        ).students).toStrictEqual('Индивидуальный словарь — ровно один ученик');
    });

    it('lets a shared dictionary have any number of students', () => {
        expect(validateDictionaryForm(validState({ scope: VocabularyScope.SHARED, studentIds: [] })).students)
            .toStrictEqual(undefined);
        expect(validateDictionaryForm(
            validState({ scope: VocabularyScope.SHARED, studentIds: ['7', '8', '9'] }),
        ).students).toStrictEqual(undefined);
    });

    it('reports the column parsing error under words', () => {
        expect(validateDictionaryForm(validState({ words: { ...columns(), translationText: '' } })).words)
            .toStrictEqual('Число строк не совпадает: слова — 2, транскрипции — 2, переводы — 0');
    });
});

describe('hasDictionaryFormErrors', () => {
    it('is false without errors', () => {
        expect(hasDictionaryFormErrors(NO_ERRORS)).toStrictEqual(false);
    });

    it('is true when any field has an error', () => {
        expect(hasDictionaryFormErrors({ ...NO_ERRORS, courseId: 'Выберите курс' })).toStrictEqual(true);
    });
});

describe('buildVocabularyPayload', () => {
    it('maps the form state and parsed rows to the request body', () => {
        expect(buildVocabularyPayload(validState({
            lessonId: '12',
            studentIds: ['7', '8'],
        }), [
            { word: 'to be fond of', transcription: '[biː fɒnd ɒv]', translation: 'питать слабость к' },
        ])).toStrictEqual({
            title: 'Unit 5 - Food & Drinks',
            scope: VocabularyScope.SHARED,
            mode: VocabularyMode.NEW_WORDS,
            courseId: 5,
            lessonId: 12,
            studentIds: [7, 8],
            words: [{ word: 'to be fond of', transcription: '[biː fɒnd ɒv]', translation: 'питать слабость к' }],
        });
    });

    it('trims the title and omits the lesson when none is chosen', () => {
        const payload = buildVocabularyPayload(validState({ title: '  Travel  ', lessonId: '' }), []);
        expect(payload.title).toStrictEqual('Travel');
        expect(payload.lessonId).toStrictEqual(undefined);
    });
});
