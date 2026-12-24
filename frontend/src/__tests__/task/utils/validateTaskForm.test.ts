import { validateTaskForm } from '@/task/utils';
import {
    fakeTaskFormState,
    fakeGapFillFormState,
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    speakingInterviewRules,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';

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
