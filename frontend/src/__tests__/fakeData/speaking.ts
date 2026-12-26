import { TranscriptionStatus } from '@/speaking/types';
import type { AudioTranscriptionDto, WorkRecordingDto } from '@/speaking/types';

/** Полный fake WorkRecordingDto — запись ответа ученика длиной 1:37, сдана на проверку. */
export const fakeWorkRecording: WorkRecordingDto = {
    audioUrl: '/audio/files/6f1c2d3e-4a5b-4c6d-8e7f-90a1b2c3d4e5',
    durationSeconds: 97,
    submittedAt: '2026-12-25T10:15:30Z',
};

/** Полный fake AudioTranscriptionDto — расшифровка готова, текст из трёх абзацев. */
export const fakeAudioTranscription: AudioTranscriptionDto = {
    status: TranscriptionStatus.READY,
    text: 'Hello, my name is Anna.\n\nI live in Moscow.\n\nThat is all.',
    errorMessage: null,
};
