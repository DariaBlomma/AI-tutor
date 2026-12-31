import { buildTaskPayload } from '@/task/utils';
import { TaskSource } from '@/task/types';
import {
    fakeTaskFormState,
    fakeGapFillFormState,
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    fakeSpeakingMonologueMechanic,
    fakeOgeSpeakingMonologueMechanic,
    fakeReadingAloudMechanic,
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

describe('buildTaskPayload', () => {
    it('builds speaking_interview payload: AUDIO context with transcript, no items', () => {
        const form = {
            ...fakeTaskFormState,
            name: 'Устная часть: Задание 3 (Интервью)',
            instruction: 'Прослушайте интервью и запишите ответы.',
            mechanic: 'SPEAKING_INTERVIEW' as const,
            examType: 'EGE' as const,
            examMechanicId: 22,
            audioUrl: '/audio/files/abc',
            transcript: '<p>текст записи</p>',
            items: [],
        };
        const payload = buildTaskPayload(form, {
            mechanic: fakeSpeakingInterviewMechanic,
            rules: speakingInterviewRules,
        });

        expect(payload).toStrictEqual({
            name: 'Устная часть: Задание 3 (Интервью)',
            instruction: 'Прослушайте интервью и запишите ответы.',
            context: JSON.stringify({
                type: 'AUDIO',
                audioUrl: '/audio/files/abc',
                transcript: '<p>текст записи</p>',
            }),
            levels: ['B2'],
            mechanic: 'SPEAKING_INTERVIEW',
            examType: 'EGE',
            examMechanicId: 22,
            isPrimary: true,
            parentTaskId: null,
            source: 'OUR_SITE',
            sourceUrl: null,
            items: [],
            topicIds: [3],
            taskTypeIds: [5],
            courseIds: [7],
        });
    });

    it('omits transcript from interview context when it is blank', () => {
        const form = {
            ...fakeTaskFormState,
            name: 'Устная часть: Задание 3 (Интервью)',
            mechanic: 'SPEAKING_INTERVIEW' as const,
            examType: 'EGE' as const,
            examMechanicId: 22,
            audioUrl: '/audio/files/abc',
            transcript: '',
            items: [],
        };
        const payload = buildTaskPayload(form, {
            mechanic: fakeSpeakingInterviewMechanic,
            rules: speakingInterviewRules,
        });

        expect(JSON.parse(payload.context ?? '{}')).toStrictEqual({
            type: 'AUDIO',
            audioUrl: '/audio/files/abc',
        });
    });

    it('builds speaking_questions payload: four prompt-only items from textarea, no context', () => {
        const form = {
            ...fakeTaskFormState,
            name: 'Устная часть: Задание 2 (Диалог-расспрос)',
            instruction: 'Задайте собеседнику четыре вопроса.',
            mechanic: 'SPEAKING_QUESTIONS' as const,
            examType: 'EGE' as const,
            examMechanicId: 21,
            speakingQuestions: FOUR_QUESTIONS,
            items: [],
        };
        const payload = buildTaskPayload(form, {
            mechanic: fakeSpeakingQuestionsMechanic,
            rules: speakingQuestionsRules,
        });

        expect(payload).toStrictEqual({
            name: 'Устная часть: Задание 2 (Диалог-расспрос)',
            instruction: 'Задайте собеседнику четыре вопроса.',
            context: null,
            levels: ['B2'],
            mechanic: 'SPEAKING_QUESTIONS',
            examType: 'EGE',
            examMechanicId: 21,
            isPrimary: true,
            parentTaskId: null,
            source: 'OUR_SITE',
            sourceUrl: null,
            items: [
                { prompt: 'Where is the museum located?', correctAnswer: null, data: null },
                { prompt: 'What are the opening hours?', correctAnswer: null, data: null },
                { prompt: 'How much is the ticket?', correctAnswer: null, data: null },
                { prompt: 'Are guided tours available?', correctAnswer: null, data: null },
            ],
            topicIds: [3],
            taskTypeIds: [5],
            courseIds: [7],
        });
    });

    it('builds speaking_monologue payload (ЕГЭ): SPEAKING context with description and 2 images, no items', () => {
        const payload = buildTaskPayload(
            {
                ...fakeTaskFormState,
                name: 'Устная часть: Задание 4 (Монолог)',
                mechanic: 'SPEAKING_MONOLOGUE' as const,
                examType: 'EGE' as const,
                examMechanicId: 24,
                monologueDescription: '<p>Imagine that you are doing a project.</p>',
                monologueImageUrls: ['/image/files/aaa', '/image/files/bbb'],
                items: [],
            },
            { mechanic: fakeSpeakingMonologueMechanic, rules: speakingMonologueRules },
        );

        expect(JSON.parse(payload.context ?? '{}')).toStrictEqual({
            type: 'SPEAKING',
            description: '<p>Imagine that you are doing a project.</p>',
            imageUrls: ['/image/files/aaa', '/image/files/bbb'],
        });
        expect(payload.items).toStrictEqual([]);
        expect(payload.mechanic).toStrictEqual('SPEAKING_MONOLOGUE');
    });

    it('builds speaking_monologue payload (ОГЭ): description only, no imageUrls in context', () => {
        const payload = buildTaskPayload(
            {
                ...fakeTaskFormState,
                mechanic: 'SPEAKING_MONOLOGUE' as const,
                examType: 'OGE' as const,
                examMechanicId: 25,
                monologueDescription: '<p>You are going to give a talk.</p>',
                monologueImageUrls: [],
                items: [],
            },
            { mechanic: fakeOgeSpeakingMonologueMechanic, rules: ogeSpeakingMonologueRules },
        );

        expect(JSON.parse(payload.context ?? '{}')).toStrictEqual({
            type: 'SPEAKING',
            description: '<p>You are going to give a talk.</p>',
        });
        expect(payload.items).toStrictEqual([]);
    });

    it('builds manual_text payload (чтение вслух): SPEAKING context with plain text, no items', () => {
        const payload = buildTaskPayload(
            {
                ...fakeTaskFormState,
                name: 'Устная часть: Задание 1 (Чтение вслух)',
                mechanic: 'READING_ALOUD' as const,
                examType: 'EGE' as const,
                examMechanicId: 26,
                manualText: 'Imagine that you are preparing a project...',
                items: [],
            },
            { mechanic: fakeReadingAloudMechanic, rules: manualTextRules },
        );

        expect(JSON.parse(payload.context ?? '{}')).toStrictEqual({
            type: 'SPEAKING',
            description: 'Imagine that you are preparing a project...',
        });
        expect(payload.items).toStrictEqual([]);
        expect(payload.mechanic).toStrictEqual('READING_ALOUD');
    });

    it('builds essay payload: ESSAY context with two variants and 2 images, no items', () => {
        const payload = buildTaskPayload(
            {
                ...fakeTaskFormState,
                name: 'Письмо: Задание 38 (Эссе)',
                mechanic: 'ESSAY' as const,
                examType: 'EGE' as const,
                examMechanicId: 28,
                essayTableDescription: 'описание таблицы',
                essayChartDescription: 'описание графика',
                essayImageUrls: ['/image/files/ccc', '/image/files/ddd'],
                items: [],
            },
            { mechanic: fakeEssayMechanic, rules: essayRules },
        );

        expect(JSON.parse(payload.context ?? '{}')).toStrictEqual({
            type: 'ESSAY',
            tableDescription: 'описание таблицы',
            chartDescription: 'описание графика',
            imageUrls: ['/image/files/ccc', '/image/files/ddd'],
        });
        expect(payload.items).toStrictEqual([]);
        expect(payload.mechanic).toStrictEqual('ESSAY');
    });

    it('drops empty optional fields to null for speaking payloads', () => {        const form = {
            ...fakeTaskFormState,
            name: '',
            instruction: '',
            mechanic: 'SPEAKING_INTERVIEW' as const,
            examType: 'EGE' as const,
            examMechanicId: 22,
            audioUrl: '/audio/files/abc',
            courseIds: [],
            items: [],
        };
        const payload = buildTaskPayload(form, {
            mechanic: fakeSpeakingInterviewMechanic,
            rules: speakingInterviewRules,
        });

        expect(payload.name).toStrictEqual(null);
        expect(payload.instruction).toStrictEqual(null);
        expect(payload.courseIds).toStrictEqual(undefined);
    });

    it('builds gap fill payload: items from textarea, word bank in context', () => {
        const payload = buildTaskPayload(fakeGapFillFormState, { mechanic: null, rules: null });

        expect(payload.mechanic).toStrictEqual('GAP_FILL');
        expect(payload.context).toStrictEqual(JSON.stringify({ type: 'TEXT', wordBank: ['go', 'went', 'have', 'had'] }));
        expect(payload.items).toStrictEqual([
            { prompt: 'I ___ to school', correctAnswer: 'went', data: JSON.stringify({ explanation: 'Past Simple' }) },
            { prompt: 'He ___ a dinner', correctAnswer: 'had', data: JSON.stringify({ explanation: 'Past Simple' }) },
        ]);
    });

    it('builds gap fill payload without context in hints_in_text mode', () => {
        const form = {
            ...fakeGapFillFormState,
            gapFillMode: 'hints_in_text' as const,
            gapFillSentences: '1. I ___ to school (go)',
            gapFillAnswers: '1. went',
            gapFillWordBank: 'go, went',
            gapFillExplanations: '',
        };
        const payload = buildTaskPayload(form, { mechanic: null, rules: null });

        expect(payload.context).toBeNull();
        expect(payload.items).toStrictEqual([
            { prompt: 'I ___ to school (go)', correctAnswer: 'went', data: null },
        ]);
    });

    describe('task source (миграция 044)', () => {
        it('sends a fixed source as its code and drops the url', () => {
            const payload = buildTaskPayload(
                { ...fakeTaskFormState, source: TaskSource.FIPI, sourceUrl: 'ignored' },
                { mechanic: null, rules: null },
            );
            expect(payload.source).toStrictEqual('FIPI');
            expect(payload.sourceUrl).toStrictEqual(null);
        });

        it('sends our site as the default source without url', () => {
            const payload = buildTaskPayload({ ...fakeTaskFormState }, { mechanic: null, rules: null });
            expect(payload.source).toStrictEqual('OUR_SITE');
            expect(payload.sourceUrl).toStrictEqual(null);
        });

        it('sends a custom source as its name with the url', () => {
            const payload = buildTaskPayload(
                {
                    ...fakeTaskFormState,
                    source: 'CUSTOM' as const,
                    sourceName: '  British Council  ',
                    sourceUrl: '  https://learnenglish.britishcouncil.org/  ',
                },
                { mechanic: null, rules: null },
            );
            expect(payload.source).toStrictEqual('British Council');
            expect(payload.sourceUrl).toStrictEqual('https://learnenglish.britishcouncil.org/');
        });
    });
});
