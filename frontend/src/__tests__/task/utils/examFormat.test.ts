import {
    buildAudioContext,
    inferLayoutFromMechanic,
    inferMechanicFallback,
    isSpeakingMechanic,
    parseExamFormatRules,
} from '@/task/utils';
import {
    fakeSpeakingQuestionsMechanic,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';

describe('inferLayoutFromMechanic', () => {
    it('maps MATCHING to matching layout', () => {
        expect(inferLayoutFromMechanic('MATCHING')).toStrictEqual('matching');
    });

    it('maps speaking mechanics to their speaking layouts', () => {
        expect(inferLayoutFromMechanic('SPEAKING_QUESTIONS')).toStrictEqual('speaking_questions');
        expect(inferLayoutFromMechanic('SPEAKING_INTERVIEW')).toStrictEqual('speaking_interview');
    });

    it('maps all other mechanics to per_item layout', () => {
        expect(inferLayoutFromMechanic('WORD_FORMATION')).toStrictEqual('per_item');
        expect(inferLayoutFromMechanic('GAP_FILL')).toStrictEqual('per_item');
        expect(inferLayoutFromMechanic('TFNS')).toStrictEqual('per_item');
    });
});

describe('isSpeakingMechanic', () => {
    it('returns true only for speaking mechanics', () => {
        expect(isSpeakingMechanic('SPEAKING_QUESTIONS')).toStrictEqual(true);
        expect(isSpeakingMechanic('SPEAKING_INTERVIEW')).toStrictEqual(true);
        expect(isSpeakingMechanic('WORD_FORMATION')).toStrictEqual(false);
        expect(isSpeakingMechanic('GAP_FILL')).toStrictEqual(false);
        expect(isSpeakingMechanic('TFNS')).toStrictEqual(false);
        expect(isSpeakingMechanic('MATCHING')).toStrictEqual(false);
    });
});

describe('parseExamFormatRules', () => {
    it('parses valid rules JSON', () => {
        expect(parseExamFormatRules(fakeSpeakingQuestionsMechanic.formatRules)).toStrictEqual(speakingQuestionsRules);
    });

    it('returns null for broken JSON', () => {
        expect(parseExamFormatRules('not-a-json')).toStrictEqual(null);
    });

    it('returns null when layout is missing', () => {
        expect(parseExamFormatRules('{"items":{"count":4}}')).toStrictEqual(null);
    });

    it('returns null for empty value', () => {
        expect(parseExamFormatRules(null)).toStrictEqual(null);
        expect(parseExamFormatRules('')).toStrictEqual(null);
    });
});

describe('inferMechanicFallback', () => {
    it('builds speaking_questions rules with items count', () => {
        const fallback = inferMechanicFallback(21, 'SPEAKING_QUESTIONS', 4);
        expect(fallback.id).toStrictEqual(21);
        expect(fallback.mechanic).toStrictEqual('SPEAKING_QUESTIONS');
        expect(parseExamFormatRules(fallback.formatRules)).toStrictEqual({
            layout: 'speaking_questions',
            items: { count: 4 },
        });
    });

    it('builds speaking_interview rules with required audio', () => {
        const fallback = inferMechanicFallback(22, 'SPEAKING_INTERVIEW', 0);
        expect(parseExamFormatRules(fallback.formatRules)).toStrictEqual({
            layout: 'speaking_interview',
            audio: { required: true },
        });
    });

    it('fills fallback metadata with empty placeholders', () => {
        const fallback = inferMechanicFallback(22, 'SPEAKING_INTERVIEW', 0);
        expect(fallback.scoring).toStrictEqual('{}');
        expect(fallback.mechanicKey).toStrictEqual('');
        expect(fallback.name).toStrictEqual('');
        expect(fallback.examTaskNumber).toStrictEqual('');
    });
});

describe('buildAudioContext', () => {
    it('builds AUDIO context with audioUrl only', () => {
        expect(JSON.parse(buildAudioContext('https://example.com/interview.mp3'))).toStrictEqual({
            type: 'AUDIO',
            audioUrl: 'https://example.com/interview.mp3',
        });
    });

    it('keeps a server file URL as is', () => {
        expect(JSON.parse(buildAudioContext('/audio/files/abc'))).toStrictEqual({
            type: 'AUDIO',
            audioUrl: '/audio/files/abc',
        });
    });

    it('includes optional transcript only when provided', () => {
        expect(JSON.parse(buildAudioContext('/audio/files/abc', '<p>текст</p>'))).toStrictEqual({
            type: 'AUDIO',
            audioUrl: '/audio/files/abc',
            transcript: '<p>текст</p>',
        });
        expect(JSON.parse(buildAudioContext('/audio/files/abc', '  '))).toStrictEqual({
            type: 'AUDIO',
            audioUrl: '/audio/files/abc',
        });
    });
});
