import { RECORDING_RULES } from '@/task/data';
import type { RecordingFlow, TaskMechanic } from '@/task/types';

/** Сдаётся ли ответ механики записью с микрофона (зеркалит TaskMechanic.isRecordedAnswer бэка). */
export function isRecordedAnswerMechanic(mechanic: TaskMechanic): boolean {
    return RECORDING_RULES[mechanic] != null;
}

/**
 * Как проходит запись в этой работе; null — механика сдаётся без записи.
 * В тренировке запись начинается сразу по кнопке; в контрольной — сама после подготовки,
 * а у интервью она заканчивается вместе с аудио интервьюера.
 */
export function recordingFlow(mechanic: TaskMechanic, isExam: boolean): RecordingFlow | null {
    const rules = RECORDING_RULES[mechanic];
    if (!rules) return null;

    return {
        isExam,
        maxSeconds: rules.limitSeconds,
        prepareSeconds: isExam ? rules.examPrepareSeconds : 0,
        canFinishEarly: !isExam || rules.examCanFinishEarly,
        endsWithTaskAudio: isExam && rules.endsWithTaskAudio,
    };
}
