import type {
    ConceptCheckSituation,
    LessonVocabBankEntry,
    ListeningAnswer,
    ListeningStatement,
    SpeakingQuestionGroup,
    SpeakingTaskStep,
} from '@/lesson/types';

// Warm-up урока «Tradition vs Relaxation»: три вопроса для обсуждения перед грамматикой.
// Follow-up к вопросам не добавлялся.
export const LESSON_2_WARMUP_QUESTIONS: SpeakingQuestionGroup[] = [
    {
        id: 'wq1',
        question:
            'When you visit family for the holidays, do you prefer to actively help with the preparations, or do you prefer to just relax and be a guest?',
    },
    {
        id: 'wq2',
        question:
            'Some people believe a perfect New Year’s Eve requires a massive feast and flawless decorations, while others think simple food and good company are enough. Where do you stand on this?',
    },
    {
        id: 'wq3',
        question:
            'What is the one holiday tradition in your family that nobody is allowed to change or cancel, no matter what?',
    },
];

// Банк слов урока 2 (слово, транскрипция, перевод) — пользователь читает и сверяет.
export const LESSON_2_WORD_BANK_INSTRUCTION = 'Read the words, check the transcription and translation.';

export const LESSON_2_WORD_BANK: LessonVocabBankEntry[] = [
    { id: 'wb1', word: 'insist on', transcription: '/ɪnˈsɪst ɒn/', translation: 'настаивать на чем-либо' },
    { id: 'wb2', word: 'handle', transcription: '/ˈhændl/', translation: 'справляться, брать на себя (ответственность/задачу)' },
    { id: 'wb3', word: 'overwhelmed', transcription: '/ˌəʊvəˈwelmd/', translation: 'перегруженный (делами, эмоциями), не справляющийся с объемом' },
    { id: 'wb4', word: 'compromise', transcription: '/ˈkɒmprəmaɪz/', translation: 'компромисс' },
    { id: 'wb5', word: 'ingredients', transcription: '/ɪnˈɡriːdiənts/', translation: 'продукты, ингредиенты' },
    { id: 'wb6', word: 'essentials', transcription: '/ɪˈsenʃlz/', translation: 'самое необходимое, базовые вещи' },
    { id: 'wb7', word: 'highlight', transcription: '/ˈhaɪlaɪt/', translation: 'лучший момент, кульминация, главная фишка' },
    { id: 'wb8', word: 'anticipation', transcription: '/ænˌtɪsɪˈpeɪʃn/', translation: 'предвкушение (приятное ожидание)' },
];

// Упражнение «Concept Check: Match the Situation»: четыре ситуации и вопрос к каждой
// (какое слово из банка описывает ситуацию). Ответы учителю — в LESSON_2_CONCEPT_CHECK_ANSWERS,
// рендерятся скрытым блоком.
export const LESSON_2_CONCEPT_CHECK_INSTRUCTION =
    'Look at the word bank above. Read the 4 situations below. Which word or phrase from the bank best describes each situation? Be ready to explain your choice in one short sentence.';

export const LESSON_2_CONCEPT_CHECK_SITUATIONS: ConceptCheckSituation[] = [
    {
        id: 'cs1',
        label: 'Situation 1',
        text: 'Your parent says: "No, we are making this specific traditional dish, no arguments, it’s a family rule!"',
        question: 'Which phrase describes their attitude?',
    },
    {
        id: 'cs2',
        label: 'Situation 2',
        text: 'You have 10 tasks, guests are arriving in 2 hours, and you feel like you have too much pressure and can barely cope.',
        question: 'Which word describes how you feel?',
    },
    {
        id: 'cs3',
        label: 'Situation 3',
        text: 'You tell your family: "Okay, you cook the main course, and I will take full responsibility for buying the drinks and cleaning up." You both agree to meet in the middle.',
        question: 'Which verb describes what you are doing with these tasks? And what is this kind of agreement called?',
    },
    {
        id: 'cs4',
        label: 'Situation 4',
        text: 'You are sitting with a cup of tea, looking at the decorations, and enjoying the calm, happy feeling right before the celebration starts. For you, having just the basic necessary things and this quiet moment is the best part of the evening.',
        question: 'Which three words from the bank describe this feeling, the basic things, and the best part?',
    },
];

/** Ответы учителю по ситуациям 1–4 — в вёрстке скрыты (только devtools). */
export const LESSON_2_CONCEPT_CHECK_ANSWERS: string[] = [
    'insist on',
    'overwhelmed',
    'handle (take full responsibility) / compromise (meet in the middle)',
    'anticipation (calm, happy feeling before), essentials (basic necessary things), highlight (the best part)',
];

// Упражнение Listening: аудио (файл в lesson/assets), расшифровка под кнопкой и утверждения
// True/False с драг-энд-дропом. Ответы — только для валидации, в интерфейс не выводятся
// (как в уроке 1); пояснения к False оставлены в данных на случай будущего фидбэка.
export const LESSON_2_LISTENING_INSTRUCTION =
    'Listen to the audio and decide if the statements are true or false. Drag each statement into the correct column.';

export const LESSON_2_LISTENING_TRANSCRIPT: string[] = [
    `Every year, my friend Mark faces the same dilemma when he visits his parents for New Year’s Eve. His mother always insists on preparing a massive traditional feast. She spends days buying fresh ingredients and hanging decorations, trying to make everything perfect. Honestly, she often gets overwhelmed by the end of December, but refuses to change her habits.`,
    `This year, Mark decided to step in. He told her that he wants to handle the essentials, like buying drinks and the main course, so she can relax. They finally reached a compromise: she cooks her favorite dish, and he takes care of the rest.`,
    `For Mark, the real highlight isn’t the food. It’s the quiet anticipation of sitting by the fireplace with his family, without anyone running around the kitchen. He believes a good celebration is about connection, not perfection.`,
];

export const LESSON_2_LISTENING_STATEMENTS: ListeningStatement[] = [
    { id: 's1', text: 'Mark visits his parents for New Year’s Eve every year and faces the same dilemma.' },
    { id: 's2', text: 'Mark’s mother prefers to order food delivery to save time and avoid holiday stress.' },
    { id: 's3', text: 'Mark’s mother spends days buying fresh ingredients and hanging decorations to make everything perfect.' },
    { id: 's4', text: 'Although Mark’s mother often gets overwhelmed by the end of December, she refuses to change her habits.' },
    { id: 's5', text: 'This year, Mark decided to stay out of the kitchen and let his mother handle all the preparations by herself.' },
    { id: 's6', text: 'Mark offered to handle the essentials, such as buying drinks and the main course, so his mother could relax.' },
    { id: 's7', text: 'Mark and his mother failed to reach a compromise and ended up arguing about the dinner plans.' },
    { id: 's8', text: 'For Mark, the real highlight of the holiday is the quiet anticipation of sitting by the fireplace, because he believes celebration is about connection, not perfection.' },
];

export const LESSON_2_LISTENING_ANSWERS: Record<string, ListeningAnswer> = {
    s1: { isTrue: true },
    s2: { isTrue: false, explanation: 'She insists on preparing a massive traditional feast herself' },
    s3: { isTrue: true },
    s4: { isTrue: true },
    s5: { isTrue: false, explanation: 'He decided to step in and handle the essentials to help her' },
    s6: { isTrue: true },
    s7: { isTrue: false, explanation: 'They finally reached a compromise' },
    s8: { isTrue: true },
};

// Открытые вопросы по аудио (упражнение 2 Listening) — Follow-up не добавлялся.
export const LESSON_2_OPEN_QUESTIONS: SpeakingQuestionGroup[] = [
    {
        id: 'oq1',
        question:
            'Why do you think Mark’s mother refuses to change her habits, even though she gets overwhelmed by the end of December?',
    },
    {
        id: 'oq2',
        question:
            'What exactly does Mark mean by "handling the essentials", and how does this specific action help his mother?',
    },
    {
        id: 'oq3',
        question:
            'Mark believes that a good celebration is about "connection, not perfection". Do you agree with this statement? Why or why not?',
    },
];

// Финальный Speaking урока 2: инструкция и четыре шага разговора со словами-подсказками
// из банка (hint words — рендерятся в скобках после задания).
export const LESSON_2_SPEAKING_TASK_INSTRUCTION =
    'Your task is to ask me 3–4 natural questions to find out about my recent New Year’s experience. I will answer them and share my story with you.';

export const LESSON_2_SPEAKING_TASK_STEPS: SpeakingTaskStep[] = [
    {
        id: 'sp1',
        label: 'Establish the baseline',
        text: 'Find out about the usual holiday roles, responsibilities, and general atmosphere in my family.',
        hintWords: ['essentials', 'insist on'],
    },
    {
        id: 'sp2',
        label: 'Dig into the emotions',
        text: 'Ask about the real stress level and her true feelings about keeping traditions.',
        hintWords: ['insist on', 'overwhelmed'],
    },
    {
        id: 'sp3',
        label: 'Clarify the solution',
        text: 'Ask for specific details about what was done to help and how the agreement was reached.',
        hintWords: ['handle', 'essentials', 'compromise'],
    },
    {
        id: 'sp4',
        label: 'Reflect on the outcome',
        text: 'Ask about the best part of the evening after the stress was over.',
        hintWords: ['highlight', 'anticipation'],
    },
];
