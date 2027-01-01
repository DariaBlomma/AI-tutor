import { TaskSource, type CreateTaskFormState, type ExamFormatRules, type ExamMechanicDropdownItem, type TaskItemDraft, type TaskResponseDto } from '@/task/types';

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
    source: TaskSource.OUR_SITE,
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
    criteria: null,
};

/** Экзамен-механика «Монолог» ЕГЭ (сид миграции 025, 2027: ровно 2 картинки, maxScore 10). */
export const fakeSpeakingMonologueMechanic: ExamMechanicDropdownItem = {
    id: 24,
    mechanicKey: 'EGE_SPEAKING_MONOLOGUE',
    name: 'Устная часть: Задание 4 (Монолог)',
    examTaskNumber: '4',
    formatVersion: 1,
    mechanic: 'SPEAKING_MONOLOGUE',
    formatRules: '{"layout":"speaking_monologue","images":{"required":true,"count":2}}',
    scoring: '{"model":"manual","maxScore":10}',
    criteria: '<h2>К1. Решение коммуникативной задачи</h2>',
};

/** Экзамен-механика «Монолог» ОГЭ (сид миграции 025, 2027: без картинок, maxScore 7). */
export const fakeOgeSpeakingMonologueMechanic: ExamMechanicDropdownItem = {
    id: 25,
    mechanicKey: 'OGE_SPEAKING_MONOLOGUE',
    name: 'Устная часть: Задание 3 (Монолог)',
    examTaskNumber: '3',
    formatVersion: 1,
    mechanic: 'SPEAKING_MONOLOGUE',
    formatRules: '{"layout":"speaking_monologue","images":{"required":false}}',
    scoring: '{"model":"manual","maxScore":7}',
    criteria: null,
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

/** Полная карточка устного «Монолога» ЕГЭ (описание + 2 картинки, TaskResponseDto) для гидрации. */
export const fakeSpeakingMonologueTask: TaskResponseDto = {
    ...fakeSpeakingInterviewTask,
    id: 103,
    publicId: 'TSK-103',
    name: 'Устная часть: Задание 4 (Монолог)',
    instruction: 'Опишите картинки.',
    context:
        '{"type":"SPEAKING","description":"<p>Imagine that you are doing a project.</p>",'
        + '"imageUrls":["/image/files/aaa","/image/files/bbb"]}',
    examMechanicId: 24,
    examTaskNumber: '4',
    mechanic: 'SPEAKING_MONOLOGUE',
    items: [],
};

/** Форма устного «Монолога» ЕГЭ: описание + 2 картинки. */
export const fakeSpeakingMonologueFormState: CreateTaskFormState = {
    ...fakeTaskFormState,
    name: 'Устная часть: Задание 4 (Монолог)',
    mechanic: 'SPEAKING_MONOLOGUE',
    examType: 'EGE',
    examMechanicId: 24,
    monologueDescription: '<p>Imagine that you are doing a project.</p>',
    monologueImageUrls: ['/image/files/aaa', '/image/files/bbb'],
    items: [],
};

/** Экзамен-механика «Чтение вслух» ЕГЭ (сид миграции 028, maxScore 1). */
export const fakeReadingAloudMechanic: ExamMechanicDropdownItem = {
    id: 26,
    mechanicKey: 'EGE_READING_ALOUD',
    name: 'Устная часть: Задание 1 (Чтение вслух)',
    examTaskNumber: '1',
    formatVersion: 1,
    mechanic: 'READING_ALOUD',
    formatRules: '{"layout":"manual_text"}',
    scoring: '{"model":"manual","maxScore":1}',
    criteria: '<h2>Фонетическая сторона речи</h2>',
};

/** Экзамен-механика «Личное письмо» ЕГЭ (сид миграции 028, maxScore 6). */
export const fakePersonalLetterMechanic: ExamMechanicDropdownItem = {
    id: 27,
    mechanicKey: 'EGE_PERSONAL_LETTER',
    name: 'Письмо: Задание 37 (Личное письмо)',
    examTaskNumber: '37',
    formatVersion: 1,
    mechanic: 'PERSONAL_LETTER',
    formatRules: '{"layout":"manual_text"}',
    scoring: '{"model":"manual","maxScore":6}',
    criteria: null,
};

/** Экзамен-механика «Эссе» ЕГЭ (сид миграции 028, maxScore 14). */
export const fakeEssayMechanic: ExamMechanicDropdownItem = {
    id: 28,
    mechanicKey: 'EGE_ESSAY',
    name: 'Письмо: Задание 38 (Эссе)',
    examTaskNumber: '38',
    formatVersion: 1,
    mechanic: 'ESSAY',
    formatRules: '{"layout":"essay","images":{"required":true,"count":2}}',
    scoring: '{"model":"manual","maxScore":14}',
    criteria: '<h2>К1. Решение коммуникативной задачи</h2>',
};

/** format_rules механик manual_text (чтение вслух, личное письмо). */
export const manualTextRules: ExamFormatRules = {
    layout: 'manual_text',
};

/** format_rules эссе (распарсенный сид миграции 028). */
export const essayRules: ExamFormatRules = {
    layout: 'essay',
    images: { required: true, count: 2 },
};

/** Полная карточка чтения вслух (TaskResponseDto) для гидрации: текст задания в description. */
export const fakeReadingAloudTask: TaskResponseDto = {
    ...fakeSpeakingInterviewTask,
    id: 104,
    publicId: 'TSK-104',
    name: 'Устная часть: Задание 1 (Чтение вслух)',
    instruction: 'Прочитайте текст вслух.',
    context: '{"type":"SPEAKING","description":"Imagine that you are preparing a project with your friend..."}',
    examMechanicId: 26,
    examTaskNumber: '1',
    mechanic: 'READING_ALOUD',
    items: [],
};

/** Полная карточка эссе (TaskResponseDto) для гидрации: два варианта + 2 картинки. */
export const fakeEssayTask: TaskResponseDto = {
    ...fakeSpeakingInterviewTask,
    id: 105,
    publicId: 'TSK-105',
    name: 'Письмо: Задание 38 (Эссе)',
    instruction: 'Comment on the data and give your opinion.',
    context:
        '{"type":"ESSAY","tableDescription":"Imagine that you are doing a project... (table)",'
        + '"chartDescription":"Imagine that you are doing a project... (chart)",'
        + '"imageUrls":["/image/files/ccc","/image/files/ddd"]}',
    examMechanicId: 28,
    examTaskNumber: '38',
    mechanic: 'ESSAY',
    items: [],
};
