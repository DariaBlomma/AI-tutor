import { validateTaskForm } from '@/task/utils';
import {
    fakeTaskFormState,
    fakeTaskItemDraft,
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    speakingInterviewRules,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';

/** Форма устного «Диалог-расспроса»: 4 вопроса-пункта (только prompt), экзамен EGE. */
function speakingQuestionsForm(prompts: string[]) {
    return {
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
}

/** Форма устного «Интервью»: только аудио, пунктов нет. */
function speakingInterviewForm(audioUrl: string) {
    return {
        ...fakeTaskFormState,
        name: 'Устная часть: Задание 3 (Интервью)',
        instruction: 'Прослушайте интервью и запишите ответы.',
        mechanic: 'SPEAKING_INTERVIEW' as const,
        examType: 'EGE' as const,
        examMechanicId: 22,
        audioUrl,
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

describe('validateTaskForm', () => {
    describe('speaking_questions layout', () => {
        it('accepts a form with exactly four filled questions', () => {
            const errors = validateTaskForm(speakingQuestionsForm([
                'Where is the museum located?',
                'What are the opening hours?',
                'How much is the ticket?',
                'Are guided tours available?',
            ]), questionsExam);
            expect(errors).toStrictEqual({ items: {} });
        });

        it('marks empty question prompts per item', () => {
            const errors = validateTaskForm(speakingQuestionsForm([
                'Where is the museum located?',
                '   ',
                'How much is the ticket?',
                'Are guided tours available?',
            ]), questionsExam);
            expect(errors).toStrictEqual({
                items: { 2: 'Введите текст вопроса' },
            });
        });

        it('requires the exact questions count from format_rules', () => {
            const errors = validateTaskForm(speakingQuestionsForm([
                'Where is the museum located?',
                'What are the opening hours?',
            ]), questionsExam);
            expect(errors).toStrictEqual({
                items: {},
                itemsCount: 'Ожидается 4 вопросов, сейчас 2',
            });
        });
    });

    describe('speaking_interview layout', () => {
        it('requires audio (link or uploaded file)', () => {
            const errors = validateTaskForm(speakingInterviewForm(''), interviewExam);
            expect(errors).toStrictEqual({
                items: {},
                audio: 'Добавьте аудио: ссылку или файл',
            });
        });

        it('accepts a form with audio filled and no items', () => {
            const errors = validateTaskForm(speakingInterviewForm('/audio/files/abc'), interviewExam);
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
    });
});
