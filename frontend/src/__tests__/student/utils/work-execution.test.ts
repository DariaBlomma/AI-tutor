import { buildRecordingFormData, describeRecordingFlow, formatElapsed } from '@/student/utils/work-execution.ts';
import { fakeRecordingFlow } from '@/__tests__/fakeData';
import type { RecorderOutput } from '@/shared/types';

const WEBM_OPUS = 'audio/webm;codecs=opus';

const fakeRecording = (mimeType = WEBM_OPUS): RecorderOutput => ({
    blob: new Blob(['recorded-audio-bytes'], { type: mimeType }),
    durationSeconds: 97,
});

describe('buildRecordingFormData', () => {
    it('appends the recording file and its duration', async () => {
        const data = buildRecordingFormData(fakeRecording());
        const file = data.get('file');

        expect(data.getAll('file')).toHaveLength(1);
        expect(file).toBeInstanceOf(File);
        expect(file && { name: (file as File).name, type: (file as File).type }).toStrictEqual({
            name: 'recording.webm',
            type: WEBM_OPUS,
        });
        expect(file && await (file as File).text()).toStrictEqual('recorded-audio-bytes');
        expect(data.get('durationSeconds')).toStrictEqual('97');
    });

    it('names an ogg recording with the ogg extension', () => {
        const data = buildRecordingFormData(fakeRecording('audio/ogg;codecs=opus'));
        const file = data.get('file') as File;

        expect(file.name).toStrictEqual('recording.ogg');
        expect(file.type).toStrictEqual('audio/ogg;codecs=opus');
    });

    it('sends only the two request fields', () => {
        const data = buildRecordingFormData(fakeRecording());

        expect(Array.from(data.keys())).toStrictEqual(['file', 'durationSeconds']);
    });

    it('does not modify the recording', () => {
        const recording = fakeRecording();
        buildRecordingFormData(recording);

        expect(recording).toStrictEqual(fakeRecording());
    });
});

describe('formatElapsed', () => {
    it('formats minutes and seconds', () => {
        expect(formatElapsed(0)).toStrictEqual('0 мин 0 с');
        expect(formatElapsed(45)).toStrictEqual('0 мин 45 с');
        expect(formatElapsed(60)).toStrictEqual('1 мин 0 с');
        expect(formatElapsed(312)).toStrictEqual('5 мин 12 с');
    });
});

describe('describeRecordingFlow', () => {
    it('describes the training recording: one attempt, stop at the limit', () => {
        expect(describeRecordingFlow(fakeRecordingFlow)).toStrictEqual(
            'Запись делается один раз — перезаписать ответ нельзя. Лимит 2:05: запись остановится сама.',
        );
    });

    it('describes the exam recording: automatic start after the countdown, automatic stop, early finish', () => {
        expect(describeRecordingFlow({ ...fakeRecordingFlow, isExam: true, prepareSeconds: 90 })).toStrictEqual(
            'Когда отсчёт закончится, запись начнётся сама. '
            + 'Запись остановится сама через 2:05 — или раньше, по кнопке «Завершить ответ». '
            + 'Готовая запись сразу уйдёт на проверку, перезаписать ответ нельзя.',
        );
    });

    it('describes the exam interview: the interviewer audio starts the recording and ends it', () => {
        expect(describeRecordingFlow({
            ...fakeRecordingFlow,
            isExam: true,
            maxSeconds: 300,
            prepareSeconds: 5,
            canFinishEarly: false,
            endsWithTaskAudio: true,
        })).toStrictEqual(
            'После отсчёта начнутся аудио интервьюера и запись. '
            + 'Остановить досрочно нельзя: запись закончится вместе с аудио. '
            + 'Готовая запись сразу уйдёт на проверку, перезаписать ответ нельзя.',
        );
    });

    it('describes an exam recording without preparation', () => {
        expect(describeRecordingFlow({ ...fakeRecordingFlow, isExam: true })).toStrictEqual(
            'Запись начнётся сразу. '
            + 'Запись остановится сама через 2:05 — или раньше, по кнопке «Завершить ответ». '
            + 'Готовая запись сразу уйдёт на проверку, перезаписать ответ нельзя.',
        );
        expect(describeRecordingFlow({ ...fakeRecordingFlow, isExam: true, endsWithTaskAudio: true })).toStrictEqual(
            'Сразу начнутся аудио интервьюера и запись. '
            + 'Остановить досрочно нельзя: запись закончится вместе с аудио. '
            + 'Готовая запись сразу уйдёт на проверку, перезаписать ответ нельзя.',
        );
    });

    it('does not modify the flow', () => {
        const flow = { ...fakeRecordingFlow, isExam: true, prepareSeconds: 150 };
        describeRecordingFlow(flow);
        expect(flow).toStrictEqual({ ...fakeRecordingFlow, isExam: true, prepareSeconds: 150 });
    });
});
