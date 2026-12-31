import { validateTaskForm } from '@/task/utils';
import { TaskSource } from '@/task/types';
import {
    fakeTaskFormState,
    fakeGapFillFormState,
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    fakeSpeakingMonologueMechanic,
    fakeOgeSpeakingMonologueMechanic,
    fakeReadingAloudMechanic,
    fakePersonalLetterMechanic,
    fakeEssayMechanic,
    speakingInterviewRules,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';
import type { ExamFormatRules } from '@/task/types';

/** format_rules устного «Монолога» ЕГЭ (распарсенный сид миграции 025). */
const speakingMonologueRules: ExamFormatRules = {
    layout: 'speaking_monologue',
    images: { required: true, count: 2 },
};

/** format_rules устного «Монолога» ОГЭ (картинок нет). */
const ogeSpeakingMonologueRules: ExamFormatRules = {
    layout: 'speaking_monologue',
    images: { required: false },
};

/** format_rules механик manual_text (чтение вслух, письмо). */
const manualTextRules: ExamFormatRules = { layout: 'manual_text' };

/** format_rules эссе (распарсенный сид миграции 028). */
const essayRules: ExamFormatRules = {
    layout: 'essay',
    images: { required: true, count: 2 },
};

const FOUR_QUESTIONS =
    '1. Where is the museum located?\n2. What are the opening hours?\n3. How much is the ticket?\n4. Are guided tours available?';

/** Форма устного «Диалог-расспроса»: вопросы одной textarea (по одному на строку), пунктов в форме нет. */
function speakingQuestionsForm(questionsText: string) {
    return {
        ...fakeTaskFormState,
        name: 'Устная часть: Задание 2 (Диалог-расспрос)',
        instruction: 'Задайте собеседнику четыре вопроса.',
        mechanic: 'SPEAKING_QUESTIONS' as const,
        examType: 'EGE' as const,
        examMechanicId: 21,
        speakingQuestions: questionsText,
        items: [],
    };
}

/** Форма устного «Интервью»: аудио + обязательная расшифровка записи, пунктов нет. */
function speakingInterviewForm(audioUrl: string, transcript = '<p>текст записи</p>') {
    return {
        ...fakeTaskFormState,
        name: 'Устная часть: Задание 3 (Интервью)',
        instruction: 'Прослушайте интервью и запишите ответы.',
        mechanic: 'SPEAKING_INTERVIEW' as const,
        examType: 'EGE' as const,
        examMechanicId: 22,
        audioUrl,
        transcript,
        items: [],
    };
}

const questionsExam = {
    mechanic: fakeSpeakingQuestionsMechanic,
    rules: speakingQuestionsRules,
};

const interviewExam = {
    mechanic: fakeSpeakingInterviewMechanic,
    rules: speakingInterviewRules,
};

/** Форма устного «Монолога»: rich-описание + картинки по слотам, пунктов нет. */
function speakingMonologueForm(description: string, imageUrls: string[]) {
    return {
        ...fakeTaskFormState,
        name: 'Устная часть: Задание 4 (Монолог)',
        mechanic: 'SPEAKING_MONOLOGUE' as const,
        examType: 'EGE' as const,
        examMechanicId: 24,
        monologueDescription: description,
        monologueImageUrls: imageUrls,
        items: [],
    };
}

const monologueExam = {
    mechanic: fakeSpeakingMonologueMechanic,
    rules: speakingMonologueRules,
};

const ogeMonologueExam = {
    mechanic: fakeOgeSpeakingMonologueMechanic,
    rules: ogeSpeakingMonologueRules,
};

/** Форма чтения вслух / письма: rich-текст задания, пунктов нет. */
function manualTextForm(text: string) {
    return {
        ...fakeTaskFormState,
        name: 'Устная часть: Задание 1 (Чтение вслух)',
        mechanic: 'READING_ALOUD' as const,
        examType: 'EGE' as const,
        examMechanicId: 26,
        manualText: text,
        items: [],
    };
}

const readingAloudExam = {
    mechanic: fakeReadingAloudMechanic,
    rules: manualTextRules,
};

/** Форма эссе: два описания + картинки [таблица, график], пунктов нет. */
function essayForm(tableDescription: string, chartDescription: string, imageUrls: string[]) {
    return {
        ...fakeTaskFormState,
        name: 'Письмо: Задание 38 (Эссе)',
        mechanic: 'ESSAY' as const,
        examType: 'EGE' as const,
        examMechanicId: 28,
        essayTableDescription: tableDescription,
        essayChartDescription: chartDescription,
        essayImageUrls: imageUrls,
        items: [],
    };
}

const essayExam = {
    mechanic: fakeEssayMechanic,
    rules: essayRules,
};

describe('validateTaskForm', () => {
    describe('speaking_questions layout', () => {
        it('accepts a form with exactly four questions, one per line', () => {
            const errors = validateTaskForm(speakingQuestionsForm(FOUR_QUESTIONS), questionsExam);
            expect(errors).toStrictEqual({ items: {} });
        });

        it('counts prompts after dropping optional numbering', () => {
            const errors = validateTaskForm(
                speakingQuestionsForm('price\nlocation'),
                questionsExam,
            );
            expect(errors).toStrictEqual({
                items: {},
                questions: 'Ожидается 4 пунктов, сейчас 2',
            });
        });

        it('requires prompts — one per line', () => {
            const errors = validateTaskForm(speakingQuestionsForm(''), questionsExam);
            expect(errors).toStrictEqual({
                items: {},
                questions: 'Введите пункты — по одному на строку',
            });
        });
    });

    describe('speaking_interview layout', () => {
        it('requires audio and transcript', () => {
            const errors = validateTaskForm(speakingInterviewForm('', ''), interviewExam);
            expect(errors).toStrictEqual({
                items: {},
                audio: 'Добавьте аудио: ссылку или файл',
                transcript: 'Укажите расшифровку записи',
            });
        });

        it('accepts a form with audio and transcript filled', () => {
            const errors = validateTaskForm(speakingInterviewForm('/audio/files/abc'), interviewExam);
            expect(errors).toStrictEqual({ items: {} });
        });
    });

    describe('speaking_monologue layout', () => {
        it('requires description and both images for ЕГЭ', () => {
            const errors = validateTaskForm(speakingMonologueForm('', []), monologueExam);
            expect(errors).toStrictEqual({
                items: {},
                monologueDescription: 'Заполните описание задания',
                monologueImages: 'Загрузите 2 картинки',
            });
        });

        it('requires the exact image count for ЕГЭ', () => {
            const errors = validateTaskForm(speakingMonologueForm('<p>описание</p>', ['/image/files/aaa']), monologueExam);
            expect(errors).toStrictEqual({
                items: {},
                monologueImages: 'Картинок должно быть ровно 2, сейчас 1',
            });
        });

        it('accepts a complete ЕГЭ monologue form', () => {
            const errors = validateTaskForm(
                speakingMonologueForm('<p>описание</p>', ['/image/files/aaa', '/image/files/bbb']),
                monologueExam,
            );
            expect(errors).toStrictEqual({ items: {} });
        });

        it('accepts an ОГЭ monologue form without images', () => {
            const errors = validateTaskForm(speakingMonologueForm('<p>описание</p>', []), ogeMonologueExam);
            expect(errors).toStrictEqual({ items: {} });
        });
    });

    describe('manual_text layout (чтение вслух, письмо)', () => {
        it('requires the task text', () => {
            const errors = validateTaskForm(manualTextForm(''), readingAloudExam);
            expect(errors).toStrictEqual({
                items: {},
                manualText: 'Заполните текст задания',
            });
        });

        it('rejects a rich text that has no visible characters', () => {
            const errors = validateTaskForm(manualTextForm('<p><br></p>'), readingAloudExam);
            expect(errors).toStrictEqual({
                items: {},
                manualText: 'Заполните текст задания',
            });
        });

        it('accepts a form with the task text as rich HTML', () => {
            const errors = validateTaskForm(
                manualTextForm('<p>Imagine that you are preparing a project...</p><p>Second paragraph.</p>'),
                readingAloudExam,
            );
            expect(errors).toStrictEqual({ items: {} });
        });

        it('accepts a personal letter form (same layout, other mechanic)', () => {
            const errors = validateTaskForm(
                { ...manualTextForm('You have received an email message...'), mechanic: 'PERSONAL_LETTER' as const, examMechanicId: 27 },
                { mechanic: fakePersonalLetterMechanic, rules: manualTextRules },
            );
            expect(errors).toStrictEqual({ items: {} });
        });
    });

    describe('essay layout', () => {
        it('requires both descriptions and both images', () => {
            const errors = validateTaskForm(essayForm('', '', []), essayExam);
            expect(errors).toStrictEqual({
                items: {},
                essayDescriptions: 'Заполните описания обоих вариантов задания',
                essayImages: 'Картинок должно быть ровно 2 (таблица и график), сейчас 0',
            });
        });

        it('reports the single missing description', () => {
            const errors = validateTaskForm(essayForm('таблица', '', ['/image/files/ccc', '/image/files/ddd']), essayExam);
            expect(errors).toStrictEqual({
                items: {},
                essayDescriptions: 'Заполните описание графика',
            });
        });

        it('treats rich descriptions without visible characters as missing', () => {
            const errors = validateTaskForm(
                essayForm('<p></p>', '<p><br></p>', ['/image/files/ccc', '/image/files/ddd']),
                essayExam,
            );
            expect(errors).toStrictEqual({
                items: {},
                essayDescriptions: 'Заполните описания обоих вариантов задания',
            });
        });

        it('accepts a complete essay form', () => {
            const errors = validateTaskForm(essayForm('т', 'г', ['/image/files/ccc', '/image/files/ddd']), essayExam);
            expect(errors).toStrictEqual({ items: {} });
        });
    });

    describe('common rules', () => {
        it('requires at least one CEFR level', () => {
            const errors = validateTaskForm(
                { ...speakingInterviewForm('/audio/files/abc'), levels: [] },
                interviewExam,
            );
            expect(errors).toStrictEqual({
                items: {},
                levels: 'Выберите хотя бы один уровень языка',
            });
        });

        it('requires at least one item for non-speaking mechanics', () => {
            const errors = validateTaskForm(
                { ...fakeTaskFormState, items: [] },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({
                items: {},
                text: 'Добавьте хотя бы один пункт задания',
            });
        });

        it('requires the material text for TFNS even when it is blank rich HTML', () => {
            const errors = validateTaskForm(
                {
                    ...fakeTaskFormState,
                    mechanic: 'TFNS' as const,
                    materialText: '<p><br></p>',
                    items: [{ ...fakeTaskFormState.items[0], answer: 'TRUE' }],
                },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({
                items: {},
                text: 'Текст обязателен для TFNS / MATCHING',
            });
        });

        it('requires name and url for a custom source', () => {
            const errors = validateTaskForm(
                { ...fakeTaskFormState, source: 'CUSTOM' as const, sourceName: '  ', sourceUrl: '' },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({
                items: {},
                source: 'Укажите название источника',
                sourceUrl: 'Укажите ссылку на источник',
            });
        });

        it('rejects a non-http url of a custom source', () => {
            const errors = validateTaskForm(
                {
                    ...fakeTaskFormState,
                    source: 'CUSTOM' as const,
                    sourceName: 'British Council',
                    sourceUrl: 'javascript:alert(1)',
                },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({
                items: {},
                sourceUrl: 'Ссылка должна начинаться с http:// или https://',
            });
        });

        it('accepts a custom source with a valid http(s) url', () => {
            const errors = validateTaskForm(
                {
                    ...fakeTaskFormState,
                    source: 'CUSTOM' as const,
                    sourceName: 'British Council',
                    sourceUrl: 'https://learnenglish.britishcouncil.org/',
                },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({ items: {} });
        });

        it('accepts fixed sources without name and url', () => {
            const errors = validateTaskForm(
                { ...fakeTaskFormState, source: TaskSource.FIPI, sourceName: 'ignored', sourceUrl: 'ignored' },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({ items: {} });
        });
    });

    describe('gap fill textareas', () => {
        it('accepts a complete word bank form without per-item errors', () => {
            const errors = validateTaskForm(fakeGapFillFormState, { mechanic: null, rules: null });
            expect(errors).toStrictEqual({ items: {} });
        });

        it('requires sentences, answers and word bank in word bank mode', () => {
            const errors = validateTaskForm(
                {
                    ...fakeGapFillFormState,
                    gapFillSentences: '',
                    gapFillAnswers: '',
                    gapFillWordBank: '',
                    gapFillExplanations: '',
                },
                { mechanic: null, rules: null },
            );
            expect(errors).toStrictEqual({
                items: {},
                gapFillSentences: 'Введите предложения — по одному на строку',
                gapFillAnswers: 'Введите ответы — по одному на строку',
                gapFillWordBank: 'Укажите слова банка — через запятую',
            });
        });

        it('rejects a sentence without the gap mark', () => {
            const errors = validateTaskForm(
                { ...fakeGapFillFormState, gapFillSentences: '1. I go to school' },
                { mechanic: null, rules: null },
            );
            expect(errors.gapFillSentences).toStrictEqual('В предложении нет пропуска «___»');
        });

        it('rejects hints in brackets in word bank mode but allows them in hints_in_text', () => {
            const withHint = { ...fakeGapFillFormState, gapFillSentences: '1. I ___ to school (go)' };
            expect(validateTaskForm(withHint, { mechanic: null, rules: null }).gapFillSentences)
                .toStrictEqual('В режиме банка слов уберите подсказку из скобок');
            expect(validateTaskForm(
                { ...withHint, gapFillMode: 'hints_in_text', gapFillWordBank: '' },
                { mechanic: null, rules: null },
            ).gapFillSentences).toBeUndefined();
        });

        it('requires as many answers as sentences', () => {
            const errors = validateTaskForm(
                { ...fakeGapFillFormState, gapFillAnswers: '1. went' },
                { mechanic: null, rules: null },
            );
            expect(errors.gapFillAnswers).toStrictEqual('Ответов (1) должно быть столько же, сколько предложений (2)');
        });

        it('requires as many explanations as sentences when provided', () => {
            const errors = validateTaskForm(
                { ...fakeGapFillFormState, gapFillExplanations: '1. Past Simple' },
                { mechanic: null, rules: null },
            );
            expect(errors.gapFillExplanations).toStrictEqual('Пояснений (1) должно быть столько же, сколько предложений (2)');
        });
    });
});
