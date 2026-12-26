import type { RecordingRules, TaskMechanic } from '@/task/types';

// Правила записи устного ответа по механике — единый источник для экрана ученика.
// null — механика сдаётся без записи (задания с автопроверкой, письмо, эссе).
// Лимит — экзаменационный плюс 5 секунд запаса; чтение вслух — по механике, без разбора ЕГЭ и ОГЭ.
// Подготовка в контрольной — как в устной части ЕГЭ; у интервью её нет, поэтому 5 секунд, чтобы взяться.
// Интервью в контрольной заканчивается вместе с аудио интервьюера, а не по лимиту.
export const RECORDING_RULES: Readonly<Record<TaskMechanic, RecordingRules | null>> = {
    WORD_FORMATION: null,
    GAP_FILL: null,
    TFNS: null,
    MATCHING: null,
    SPEAKING_MONOLOGUE: {
        limitSeconds: 125,
        examPrepareSeconds: 150,
        examCanFinishEarly: true,
        endsWithTaskAudio: false,
    },
    READING_ALOUD: {
        limitSeconds: 125,
        examPrepareSeconds: 90,
        examCanFinishEarly: true,
        endsWithTaskAudio: false,
    },
    SPEAKING_QUESTIONS: {
        limitSeconds: 95,
        examPrepareSeconds: 90,
        examCanFinishEarly: true,
        endsWithTaskAudio: false,
    },
    SPEAKING_INTERVIEW: {
        limitSeconds: 300,
        examPrepareSeconds: 5,
        examCanFinishEarly: false,
        endsWithTaskAudio: true,
    },
    PERSONAL_LETTER: null,
    ESSAY: null,
};
