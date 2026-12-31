import { createEmptyTaskForm, taskToFormState } from '@/task/utils';
import {
    fakeSpeakingInterviewTask,
    fakeSpeakingQuestionsTask,
    fakeGapFillTask,
    fakeSpeakingMonologueTask,
    fakeReadingAloudTask,
    fakeEssayTask,
} from '@/__tests__/fakeData';

describe('createEmptyTaskForm', () => {
    it('returns an empty generic WORD_FORMATION form with one blank item', () => {
        expect(createEmptyTaskForm()).toStrictEqual({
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
            source: 'OUR_SITE',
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
            items: [{ id: 1, prompt: '', answer: '', base: '', options: '', explanation: '' }],
            courseIds: [],
        });
    });
});

describe('taskToFormState', () => {
    it('hydrates a speaking_interview task: audio and transcript from context, no items', () => {
        expect(taskToFormState(fakeSpeakingInterviewTask)).toStrictEqual({
            name: 'Устная часть: Задание 3 (Интервью)',
            instruction: 'Прослушайте фрагмент интервью и запишите ответы.',
            topicIds: [],
            grammarTypeIds: [],
            mechanic: 'SPEAKING_INTERVIEW',
            levels: ['B2'],
            examType: 'EGE',
            examMechanicId: 22,
            isPrimary: true,
            parentTaskId: null,
            source: 'OUR_SITE',
            sourceName: '',
            sourceUrl: '',
            materialTitle: '',
            materialText: '',
            audioUrl: '/audio/files/abc',
            transcript: '<p>текст записи</p>',
            matchingStatements: '',
            matchingAnswers: '',
            speakingQuestions: '',
            monologueDescription: '',
            monologueImageUrls: [],
            manualText: '',
            essayTableDescription: '',
            essayChartDescription: '',
            essayImageUrls: [],
            gapFillMode: 'hints_in_text',
            gapFillSentences: '',
            gapFillAnswers: '',
            gapFillWordBank: '',
            gapFillExplanations: '',
            items: [],
            courseIds: [],
        });
    });

    it('hydrates a speaking_questions task: numbered questions textarea, no item drafts', () => {
        const form = taskToFormState(fakeSpeakingQuestionsTask);
        expect(form.speakingQuestions).toStrictEqual(
            '1. Where is the museum located?\n2. What are the opening hours?\n3. How much is the ticket?\n4. Are guided tours available?',
        );
        expect(form.items).toStrictEqual([]);
        expect(form.audioUrl).toStrictEqual('');
        expect(form.transcript).toStrictEqual('');
        expect(form.mechanic).toStrictEqual('SPEAKING_QUESTIONS');
        expect(form.examType).toStrictEqual('EGE');
        expect(form.examMechanicId).toStrictEqual(21);
        expect(form.matchingStatements).toStrictEqual('');
        expect(form.matchingAnswers).toStrictEqual('');
    });

    it('hydrates a speaking_monologue task: description and images from SPEAKING context, no items', () => {
        const form = taskToFormState(fakeSpeakingMonologueTask);
        expect(form.mechanic).toStrictEqual('SPEAKING_MONOLOGUE');
        expect(form.examType).toStrictEqual('EGE');
        expect(form.examMechanicId).toStrictEqual(24);
        expect(form.monologueDescription).toStrictEqual('<p>Imagine that you are doing a project.</p>');
        expect(form.monologueImageUrls).toStrictEqual(['/image/files/aaa', '/image/files/bbb']);
        expect(form.items).toStrictEqual([]);
        expect(form.audioUrl).toStrictEqual('');
        expect(form.transcript).toStrictEqual('');
    });

    it('hydrates a reading_aloud task: plain text from SPEAKING context, no items', () => {
        const form = taskToFormState(fakeReadingAloudTask);
        expect(form.mechanic).toStrictEqual('READING_ALOUD');
        expect(form.examType).toStrictEqual('EGE');
        expect(form.examMechanicId).toStrictEqual(26);
        expect(form.manualText).toStrictEqual('Imagine that you are preparing a project with your friend...');
        expect(form.monologueDescription).toStrictEqual('');
        expect(form.essayTableDescription).toStrictEqual('');
        expect(form.essayImageUrls).toStrictEqual([]);
        expect(form.items).toStrictEqual([]);
        expect(form.audioUrl).toStrictEqual('');
    });

    it('hydrates an essay task: two variants and 2 images from ESSAY context, no items', () => {
        const form = taskToFormState(fakeEssayTask);
        expect(form.mechanic).toStrictEqual('ESSAY');
        expect(form.examType).toStrictEqual('EGE');
        expect(form.examMechanicId).toStrictEqual(28);
        expect(form.essayTableDescription).toStrictEqual('Imagine that you are doing a project... (table)');
        expect(form.essayChartDescription).toStrictEqual('Imagine that you are doing a project... (chart)');
        expect(form.essayImageUrls).toStrictEqual(['/image/files/ccc', '/image/files/ddd']);
        expect(form.manualText).toStrictEqual('');
        expect(form.monologueDescription).toStrictEqual('');
        expect(form.items).toStrictEqual([]);
    });

    it('hydrates a gap fill task: numbered textareas and word bank mode from context', () => {
        const form = taskToFormState(fakeGapFillTask);

        expect(form.mechanic).toStrictEqual('GAP_FILL');
        expect(form.gapFillMode).toStrictEqual('word_bank');
        expect(form.gapFillSentences).toStrictEqual('1. I ___ to school\n2. He ___ a dinner');
        expect(form.gapFillAnswers).toStrictEqual('1. went\n2. had');
        expect(form.gapFillWordBank).toStrictEqual('go, went, have, had');
        expect(form.gapFillExplanations).toStrictEqual('1. Past Simple\n2. Past Simple');
        expect(form.items).toStrictEqual([]);
    });

    it('hydrates a custom source: name from source, url from sourceUrl', () => {
        const form = taskToFormState({
            ...fakeSpeakingInterviewTask,
            source: 'British Council',
            sourceUrl: 'https://learnenglish.britishcouncil.org/',
        });

        expect(form.source).toStrictEqual('CUSTOM');
        expect(form.sourceName).toStrictEqual('British Council');
        expect(form.sourceUrl).toStrictEqual('https://learnenglish.britishcouncil.org/');
    });

    it('hydrates a fixed source code, empty name/url; legacy empty source falls back to OUR_SITE', () => {
        const fipiForm = taskToFormState({ ...fakeSpeakingInterviewTask, source: 'FIPI', sourceUrl: null });
        expect(fipiForm.source).toStrictEqual('FIPI');
        expect(fipiForm.sourceName).toStrictEqual('');
        expect(fipiForm.sourceUrl).toStrictEqual('');

        const defaultForm = taskToFormState({ ...fakeSpeakingInterviewTask, source: null, sourceUrl: null });
        expect(defaultForm.source).toStrictEqual('OUR_SITE');
        expect(defaultForm.sourceName).toStrictEqual('');
        expect(defaultForm.sourceUrl).toStrictEqual('');
    });

    it('hydrates a gap fill task with hints in brackets as hints_in_text mode without word bank', () => {
        const task = {
            ...fakeGapFillTask,
            context: null,
            items: [
                { id: 1, prompt: 'I ___ to school (go)', correctAnswer: 'went', data: null, position: 0 },
            ],
        };
        const form = taskToFormState(task);

        expect(form.gapFillMode).toStrictEqual('hints_in_text');
        expect(form.gapFillSentences).toStrictEqual('1. I ___ to school (go)');
        expect(form.gapFillWordBank).toStrictEqual('');
        expect(form.gapFillAnswers).toStrictEqual('1. went');
    });
});
