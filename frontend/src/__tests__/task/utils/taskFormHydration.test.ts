import { createEmptyTaskForm, taskToFormState } from '@/task/utils';
import { fakeSpeakingInterviewTask, fakeSpeakingQuestionsTask } from '@/__tests__/fakeData';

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
            materialTitle: '',
            materialText: '',
            audioUrl: '',
            transcript: '',
            matchingStatements: '',
            matchingAnswers: '',
            items: [{ id: 1, prompt: '', answer: '', base: '', options: '', explanation: '' }],
            courseIds: [],
        });
    });
});

describe('taskToFormState', () => {
    it('hydrates a speaking_interview task: audio from context, no items', () => {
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
            materialTitle: '',
            materialText: '',
            audioUrl: '/audio/files/abc',
            transcript: '',
            matchingStatements: '',
            matchingAnswers: '',
            items: [],
            courseIds: [],
        });
    });

    it('hydrates a speaking_questions task: four prompt-only drafts, no audio', () => {
        const form = taskToFormState(fakeSpeakingQuestionsTask);
        expect(form.items).toStrictEqual([
            { id: -1, prompt: 'Where is the museum located?', answer: '', base: '', options: '', explanation: '' },
            { id: -2, prompt: 'What are the opening hours?', answer: '', base: '', options: '', explanation: '' },
            { id: -3, prompt: 'How much is the ticket?', answer: '', base: '', options: '', explanation: '' },
            { id: -4, prompt: 'Are guided tours available?', answer: '', base: '', options: '', explanation: '' },
        ]);
        expect(form.audioUrl).toStrictEqual('');
        expect(form.transcript).toStrictEqual('');
        expect(form.mechanic).toStrictEqual('SPEAKING_QUESTIONS');
        expect(form.examType).toStrictEqual('EGE');
        expect(form.examMechanicId).toStrictEqual(21);
        expect(form.matchingStatements).toStrictEqual('');
        expect(form.matchingAnswers).toStrictEqual('');
    });
});
