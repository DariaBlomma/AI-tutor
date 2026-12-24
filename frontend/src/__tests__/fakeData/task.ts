import type {
    CreateTaskFormState,
    ExamFormatRules,
    ExamMechanicDropdownItem,
    TaskItemDraft,
    TaskResponseDto,
} from '@/task/types';

// Полные схемы-фикстуры домена «задание» (чикагская школа: тесты берут их с {...fake, override},
// чтобы ловить потерю/затирание соседних полей — FRONTEND_CODE_STYLE.md, раздел 11.3).

/** Полный черновик одного пункта (WORD_FORMATION). */
export const fakeTaskItemDraft: TaskItemDraft = {
    id: 1,
    prompt: 'She is a very ___ (KIND) person.',
    answer: 'KINDNESS',
    base: 'KIND',
    options: '',
    explanation: 'Суффикс -ness образует существительное',
};

/** Полная форма задания-основа: обычное задание WORD_FORMATION, без экзамена. */
export const fakeTaskFormState: CreateTaskFormState = {
    name: 'Word formation — personality',
    instruction: 'Образуйте нужную форму слова',
    topicIds: [3],
    grammarTypeIds: [5],
    mechanic: 'WORD_FORMATION',
    levels: ['B2'],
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
    speakingQuestions: '',
    gapFillMode: 'word_bank',
    gapFillSentences: '',
    gapFillAnswers: '',
    gapFillWordBank: '',
    gapFillExplanations: '',
    items: [fakeTaskItemDraft],
    courseIds: [7],
};

/** Полная форма gap fill (режим «банк слов»): предложения, ответы, банк и пояснения 1:1. */
export const fakeGapFillFormState: CreateTaskFormState = {
    ...fakeTaskFormState,
    name: 'Past Simple — gap fill',
    mechanic: 'GAP_FILL',
    gapFillMode: 'word_bank',
    gapFillSentences: '1. I ___ to school\n2. He ___ a dinner',
    gapFillAnswers: '1. went\n2. had',
    gapFillWordBank: 'go, went, have, had',
    gapFillExplanations: '1. Past Simple\n2. Past Simple',
    items: [],
};

/** Экзамен-механика «Задать вопросы» (сид миграции 021, EGE 2027). */
export const fakeSpeakingQuestionsMechanic: ExamMechanicDropdownItem = {
    id: 21,
    mechanicKey: 'EGE_SPEAKING_QUESTIONS',
    name: 'Устная часть: Задание 2 (Диалог-расспрос)',
    examTaskNumber: '2',
    formatVersion: 1,
    mechanic: 'SPEAKING_QUESTIONS',
    formatRules: '{"layout":"speaking_questions","items":{"count":4},"answer":{"type":"none"}}',
    scoring: '{"model":"manual","maxScore":4}',
};

/** Экзамен-механика «Интервью» (сид миграции 021, EGE 2027). */
export const fakeSpeakingInterviewMechanic: ExamMechanicDropdownItem = {
    id: 22,
    mechanicKey: 'EGE_SPEAKING_INTERVIEW',
    name: 'Устная часть: Задание 3 (Интервью)',
    examTaskNumber: '3',
    formatVersion: 1,
    mechanic: 'SPEAKING_INTERVIEW',
    formatRules: '{"layout":"speaking_interview","audio":{"required":true}}',
    scoring: '{"model":"manual","maxScore":5}',
};

/** format_rules устного «Диалог-расспроса» (распарсенный сид). */
export const speakingQuestionsRules: ExamFormatRules = {
    layout: 'speaking_questions',
    items: { count: 4 },
    answer: { type: 'none' },
};

/** format_rules устного «Интервью» (распарсенный сид). */
export const speakingInterviewRules: ExamFormatRules = {
    layout: 'speaking_interview',
    audio: { required: true },
};

/** Полная карточка устного «Интервью» (TaskResponseDto) для гидрации формы. */
export const fakeSpeakingInterviewTask: TaskResponseDto = {
    id: 100,
    publicId: 'TSK-100',
    name: 'Устная часть: Задание 3 (Интервью)',
    previewText: null,
    instruction: 'Прослушайте фрагмент интервью и запишите ответы.',
    context: '{"type":"AUDIO","audioUrl":"/audio/files/abc","transcript":"<p>текст записи</p>"}',
    isMixed: false,
    levels: ['B2'],
    examType: 'EGE',
    examMechanicId: 22,
    examTaskNumber: '3',
    isPrimary: true,
    parentTaskId: null,
    topics: [],
    taskTypes: [],
    items: [],
    mechanic: 'SPEAKING_INTERVIEW',
    createdAt: '2026-12-21T10:00:00Z',
    courseIds: [],
};

/** Полная карточка устного «Диалог-расспроса» (4 вопроса-пункта без эталона). */
export const fakeSpeakingQuestionsTask: TaskResponseDto = {
    ...fakeSpeakingInterviewTask,
    id: 101,
    publicId: 'TSK-101',
    name: 'Устная часть: Задание 2 (Диалог-расспрос)',
    instruction: 'Задайте собеседнику четыре вопроса.',
    context: null,
    examMechanicId: 21,
    examTaskNumber: '2',
    mechanic: 'SPEAKING_QUESTIONS',
    items: [
        { id: 1, prompt: 'Where is the museum located?', correctAnswer: null, data: null, position: 0 },
        { id: 2, prompt: 'What are the opening hours?', correctAnswer: null, data: null, position: 1 },
        { id: 3, prompt: 'How much is the ticket?', correctAnswer: null, data: null, position: 2 },
        { id: 4, prompt: 'Are guided tours available?', correctAnswer: null, data: null, position: 3 },
    ],
};

/** Полная карточка gap fill с банком слов и двумя пунктами (TaskResponseDto) для гидрации. */
export const fakeGapFillTask: TaskResponseDto = {
    ...fakeSpeakingInterviewTask,
    id: 102,
    publicId: 'TSK-102',
    name: 'Past Simple — gap fill',
    instruction: 'Впишите слово в пропуск.',
    context: '{"type":"TEXT","wordBank":["go","went","have","had"]}',
    examType: 'NONE',
    examMechanicId: null,
    examTaskNumber: null,
    mechanic: 'GAP_FILL',
    items: [
        { id: 1, prompt: 'I ___ to school', correctAnswer: 'went', data: '{"explanation":"Past Simple"}', position: 0 },
        { id: 2, prompt: 'He ___ a dinner', correctAnswer: 'had', data: '{"explanation":"Past Simple"}', position: 1 },
    ],
};
