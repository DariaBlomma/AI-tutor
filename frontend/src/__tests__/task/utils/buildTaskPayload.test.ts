import { buildTaskPayload } from '@/task/utils';
import {
    fakeTaskFormState,
    fakeTaskItemDraft,
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    speakingInterviewRules,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';

describe('buildTaskPayload', () => {
    it('builds speaking_interview payload: AUDIO context, no items', () => {
        const form = {
            ...fakeTaskFormState,
            name: 'Устная часть: Задание 3 (Интервью)',
            instruction: 'Прослушайте интервью и запишите ответы.',
            mechanic: 'SPEAKING_INTERVIEW' as const,
            examType: 'EGE' as const,
            examMechanicId: 22,
            audioUrl: '/audio/files/abc',
            items: [],
        };
        const payload = buildTaskPayload(form, {
            mechanic: fakeSpeakingInterviewMechanic,
            rules: speakingInterviewRules,
        });

        expect(payload).toStrictEqual({
            name: 'Устная часть: Задание 3 (Интервью)',
            instruction: 'Прослушайте интервью и запишите ответы.',
            context: JSON.stringify({ type: 'AUDIO', audioUrl: '/audio/files/abc' }),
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

    it('builds speaking_questions payload: four prompt-only items, no context', () => {
        const prompts = [
            'Where is the museum located?',
            'What are the opening hours?',
            'How much is the ticket?',
            'Are guided tours available?',
        ];
        const form = {
            ...fakeTaskFormState,
            name: 'Устная часть: Задание 2 (Диалог-расспрос)',
            instruction: 'Задайте собеседнику четыре вопроса.',
            mechanic: 'SPEAKING_QUESTIONS' as const,
            examType: 'EGE' as const,
            examMechanicId: 21,
            items: prompts.map((prompt, index) => ({
                ...fakeTaskItemDraft,
                id: index + 1,
                prompt,
                answer: '',
                base: '',
                options: '',
                explanation: '',
            })),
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
            items: prompts.map((prompt) => ({
                prompt,
                correctAnswer: null,
                data: null,
            })),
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
