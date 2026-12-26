import {
    RECORDING_MISSING_LABELS,
    TRANSCRIPTION_STATUS_LABELS,
    isTranscriptionInProgress,
    transcriptionDraftHtml,
} from '@/speaking/utils/work-recording.ts';
import { TranscriptionStatus } from '@/speaking/types';
import { fakeAudioTranscription } from '@/__tests__/fakeData';

const ALL_STATUSES = Object.values(TranscriptionStatus);

describe('transcriptionDraftHtml', () => {
    it('converts paragraphs of the ready text to HTML', () => {
        expect(transcriptionDraftHtml(fakeAudioTranscription)).toStrictEqual(
            '<p>Hello, my name is Anna.</p><p>I live in Moscow.</p><p>That is all.</p>',
        );
    });

    it('keeps a single line break as <br>', () => {
        expect(transcriptionDraftHtml({ ...fakeAudioTranscription, text: 'First line\nSecond line' }))
            .toStrictEqual('<p>First line<br>Second line</p>');
    });

    it('escapes markup and ampersands in the recognized text', () => {
        expect(transcriptionDraftHtml({ ...fakeAudioTranscription, text: '<b>bold</b> & <script>x</script>' }))
            .toStrictEqual('<p>&lt;b&gt;bold&lt;/b&gt; &amp; &lt;script&gt;x&lt;/script&gt;</p>');
    });

    it('returns an empty string unless the status is READY', () => {
        const inProgress = ALL_STATUSES.filter((status) => status !== TranscriptionStatus.READY);
        for (const status of inProgress) {
            expect(transcriptionDraftHtml({ ...fakeAudioTranscription, status })).toStrictEqual('');
        }
    });

    it('returns an empty string when there is no text or no transcription', () => {
        expect(transcriptionDraftHtml({ ...fakeAudioTranscription, text: '' })).toStrictEqual('');
        expect(transcriptionDraftHtml({ ...fakeAudioTranscription, text: null })).toStrictEqual('');
        expect(transcriptionDraftHtml(null)).toStrictEqual('');
        expect(transcriptionDraftHtml(undefined)).toStrictEqual('');
    });

    it('does not modify the transcription', () => {
        const source = { ...fakeAudioTranscription };
        transcriptionDraftHtml(source);
        expect(source).toStrictEqual(fakeAudioTranscription);
    });
});

describe('isTranscriptionInProgress', () => {
    it('is true while the transcription is pending or running', () => {
        expect(isTranscriptionInProgress({ ...fakeAudioTranscription, status: TranscriptionStatus.PENDING }))
            .toStrictEqual(true);
        expect(isTranscriptionInProgress({ ...fakeAudioTranscription, status: TranscriptionStatus.IN_PROGRESS }))
            .toStrictEqual(true);
    });

    it('is false once the transcription finished or failed', () => {
        expect(isTranscriptionInProgress(fakeAudioTranscription)).toStrictEqual(false);
        expect(isTranscriptionInProgress({ ...fakeAudioTranscription, status: TranscriptionStatus.FAILED }))
            .toStrictEqual(false);
    });

    it('is false without a transcription', () => {
        expect(isTranscriptionInProgress(null)).toStrictEqual(false);
        expect(isTranscriptionInProgress(undefined)).toStrictEqual(false);
    });
});

describe('TRANSCRIPTION_STATUS_LABELS', () => {
    it('has a non-empty label for every status', () => {
        const labels = Object.fromEntries(ALL_STATUSES.map((status) => [status, TRANSCRIPTION_STATUS_LABELS[status]]));
        expect(Object.values(labels).every((label) => label.trim().length > 0)).toStrictEqual(true);
        expect(Object.keys(labels)).toStrictEqual(ALL_STATUSES);
    });
});

describe('RECORDING_MISSING_LABELS', () => {
    it('tells an off-site audio from a purged recording', () => {
        expect(RECORDING_MISSING_LABELS.offSite).toStrictEqual('Аудио отправлено вне сайта');
        expect(RECORDING_MISSING_LABELS.purged).toStrictEqual('Аудио больше не хранится');
    });
});
