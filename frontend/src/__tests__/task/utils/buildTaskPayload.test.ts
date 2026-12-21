import { buildTaskPayload } from '@/task/utils';
import {
    fakeTaskFormState,
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    speakingInterviewRules,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';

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

    it('drops empty optional fields to null for speaking payloads', () => {
        const form = {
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
});
