import { RECORDING_RULES, TASK_MECHANICS_LABELS } from '@/task/data';
import { isRecordedAnswerMechanic, recordingFlow } from '@/task/utils/recording-answer.ts';
import type { TaskMechanic } from '@/task/types';

const ALL_MECHANICS = Object.keys(TASK_MECHANICS_LABELS) as TaskMechanic[];

describe('recordingFlow', () => {
    it('is null for the mechanics submitted without a recording', () => {
        for (const mechanic of ALL_MECHANICS) {
            if (RECORDING_RULES[mechanic] !== null) continue;
            expect(recordingFlow(mechanic, false)).toStrictEqual(null);
            expect(recordingFlow(mechanic, true)).toStrictEqual(null);
        }
    });

    it('starts a training recording immediately, with the exam limit plus 5 seconds', () => {
        expect(recordingFlow('SPEAKING_MONOLOGUE', false)).toStrictEqual({
            isExam: false,
            maxSeconds: 125,
            prepareSeconds: 0,
            canFinishEarly: true,
            endsWithTaskAudio: false,
        });
        expect(recordingFlow('READING_ALOUD', false)?.maxSeconds).toStrictEqual(125);
        expect(recordingFlow('SPEAKING_QUESTIONS', false)?.maxSeconds).toStrictEqual(95);
        expect(recordingFlow('SPEAKING_INTERVIEW', false)?.maxSeconds).toStrictEqual(300);
    });

    it('prepares in the exam like in the oral part of the exam', () => {
        expect(recordingFlow('READING_ALOUD', true)).toStrictEqual({
            isExam: true,
            maxSeconds: 125,
            prepareSeconds: 90,
            canFinishEarly: true,
            endsWithTaskAudio: false,
        });
        expect(recordingFlow('SPEAKING_QUESTIONS', true)).toStrictEqual({
            isExam: true,
            maxSeconds: 95,
            prepareSeconds: 90,
            canFinishEarly: true,
            endsWithTaskAudio: false,
        });
        expect(recordingFlow('SPEAKING_MONOLOGUE', true)).toStrictEqual({
            isExam: true,
            maxSeconds: 125,
            prepareSeconds: 150,
            canFinishEarly: true,
            endsWithTaskAudio: false,
        });
    });

    it('starts the exam interview after a short delay and ends it together with the interviewer audio', () => {
        expect(recordingFlow('SPEAKING_INTERVIEW', true)).toStrictEqual({
            isExam: true,
            maxSeconds: 300,
            prepareSeconds: 5,
            canFinishEarly: false,
            endsWithTaskAudio: true,
        });
    });

    it('leaves the training interview under the student control', () => {
        expect(recordingFlow('SPEAKING_INTERVIEW', false)).toStrictEqual({
            isExam: false,
            maxSeconds: 300,
            prepareSeconds: 0,
            canFinishEarly: true,
            endsWithTaskAudio: false,
        });
    });
});

describe('isRecordedAnswerMechanic', () => {
    it('is true exactly for the mechanics with rules', () => {
        const recorded = ALL_MECHANICS.filter((mechanic) => isRecordedAnswerMechanic(mechanic));
        expect(recorded.sort()).toStrictEqual(
            ['SPEAKING_MONOLOGUE', 'READING_ALOUD', 'SPEAKING_QUESTIONS', 'SPEAKING_INTERVIEW'].sort(),
        );
    });

    it('is false for letters and essays — they are submitted without a recording', () => {
        expect(isRecordedAnswerMechanic('PERSONAL_LETTER')).toStrictEqual(false);
        expect(isRecordedAnswerMechanic('ESSAY')).toStrictEqual(false);
    });
});

describe('RECORDING_RULES', () => {
    it('has an entry for every mechanic of the catalog', () => {
        expect(Object.keys(RECORDING_RULES).sort()).toStrictEqual([...ALL_MECHANICS].sort());
    });
});
