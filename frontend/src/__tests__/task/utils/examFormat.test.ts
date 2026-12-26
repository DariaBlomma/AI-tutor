import {
    buildAudioContext,
    buildEssayContext,
    buildManualTextContext,
    buildMonologueContext,
    inferLayoutFromMechanic,
    inferMechanicFallback,
    isManualReviewMechanic,
    isManualTextMechanic,
    mechanicChipLabel,
    monologueImagesCount,
    monologueImagesRequired,
    parseExamFormatRules,
    sortExamMechanicsForDropdown,
} from '@/task/utils';
import {
    fakeSpeakingInterviewMechanic,
    fakeSpeakingQuestionsMechanic,
    speakingQuestionsRules,
} from '@/__tests__/fakeData';
import type { ExamFormatRules, ExamMechanicDropdownItem } from '@/task/types';

/** format_rules устного «Монолога» ЕГЭ (распарсенный сид миграции 025). */
const speakingMonologueRules: ExamFormatRules = {
    layout: 'speaking_monologue',
    images: { required: true, count: 2 },
};

/** format_rules устного «Монолога» ОГЭ (картинок нет). */
const ogeSpeakingMonologueRules: ExamFormatRules = {
    layout: 'speaking_monologue',
    images: { required: false },
};

describe('inferLayoutFromMechanic', () => {
    it('maps MATCHING to matching layout', () => {
        expect(inferLayoutFromMechanic('MATCHING')).toStrictEqual('matching');
    });

    it('maps speaking mechanics to their speaking layouts', () => {
        expect(inferLayoutFromMechanic('SPEAKING_QUESTIONS')).toStrictEqual('speaking_questions');
        expect(inferLayoutFromMechanic('SPEAKING_INTERVIEW')).toStrictEqual('speaking_interview');
    });

    it('maps manual-text and essay mechanics to their layouts', () => {
        expect(inferLayoutFromMechanic('READING_ALOUD')).toStrictEqual('manual_text');
        expect(inferLayoutFromMechanic('PERSONAL_LETTER')).toStrictEqual('manual_text');
        expect(inferLayoutFromMechanic('ESSAY')).toStrictEqual('essay');
    });

    it('maps all other mechanics to per_item layout', () => {
        expect(inferLayoutFromMechanic('WORD_FORMATION')).toStrictEqual('per_item');
        expect(inferLayoutFromMechanic('GAP_FILL')).toStrictEqual('per_item');
        expect(inferLayoutFromMechanic('TFNS')).toStrictEqual('per_item');
    });
});

describe('isManualReviewMechanic', () => {
    it('returns true only for manual-review mechanics', () => {
        expect(isManualReviewMechanic('SPEAKING_QUESTIONS')).toStrictEqual(true);
        expect(isManualReviewMechanic('SPEAKING_INTERVIEW')).toStrictEqual(true);
        expect(isManualReviewMechanic('SPEAKING_MONOLOGUE')).toStrictEqual(true);
        expect(isManualReviewMechanic('READING_ALOUD')).toStrictEqual(true);
        expect(isManualReviewMechanic('PERSONAL_LETTER')).toStrictEqual(true);
        expect(isManualReviewMechanic('ESSAY')).toStrictEqual(true);
        expect(isManualReviewMechanic('WORD_FORMATION')).toStrictEqual(false);
        expect(isManualReviewMechanic('GAP_FILL')).toStrictEqual(false);
        expect(isManualReviewMechanic('TFNS')).toStrictEqual(false);
        expect(isManualReviewMechanic('MATCHING')).toStrictEqual(false);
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

describe('mechanicChipLabel', () => {
    it('returns exam mechanic catalog name for MATCHING', () => {
        expect(mechanicChipLabel('MATCHING', '1. Аудирование')).toStrictEqual('1. Аудирование');
    });

    it('falls back to regular label for MATCHING without exam mechanic name', () => {
        expect(mechanicChipLabel('MATCHING', null)).toStrictEqual('Matching');
        expect(mechanicChipLabel('MATCHING', undefined)).toStrictEqual('Matching');
        expect(mechanicChipLabel('MATCHING', '')).toStrictEqual('Matching');
        expect(mechanicChipLabel('MATCHING', '   ')).toStrictEqual('Matching');
    });

    it('keeps regular label for other mechanics even with exam mechanic name', () => {
        expect(mechanicChipLabel('GAP_FILL', '19-24. Грамматика')).toStrictEqual('Gap fill');
        expect(mechanicChipLabel('SPEAKING_INTERVIEW', 'Устная часть: Задание 3 (Интервью)')).toStrictEqual('Интервью');
        expect(mechanicChipLabel('TFNS', null)).toStrictEqual('True / False / Not stated');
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

describe('sortExamMechanicsForDropdown', () => {
    const listeningMechanic: ExamMechanicDropdownItem = {
        id: 11,
        mechanicKey: 'EGE_LISTENING_MATCHING',
        name: '1. Аудирование',
        examTaskNumber: '1',
        formatVersion: 1,
        mechanic: 'MATCHING',
        formatRules: '{"layout":"matching","items":{"count":7},"answer":{"type":"enum","range":["A","F"],"pairs":6}}',
        scoring: '{"model":"deduction","maxScore":2,"perError":1,"floor":0,"expectedAnswers":6}',
    };

    const grammarMechanic: ExamMechanicDropdownItem = {
        id: 12,
        mechanicKey: 'EGE_GRAMMAR',
        name: '19-24. Грамматика',
        examTaskNumber: '19-24',
        formatVersion: 1,
        mechanic: 'GAP_FILL',
        formatRules: '{"layout":"per_item","items":{"count":6},"answer":{"type":"text"}}',
        scoring: '{"model":"per_correct","pointsPerCorrect":1,"expectedAnswers":6}',
    };

    it('puts speaking mechanics last, ordered by exam task number', () => {
        const result = sortExamMechanicsForDropdown([
            fakeSpeakingQuestionsMechanic,
            listeningMechanic,
            fakeSpeakingInterviewMechanic,
            grammarMechanic,
        ]);
        expect(result).toStrictEqual([
            listeningMechanic,
            grammarMechanic,
            fakeSpeakingQuestionsMechanic,
            fakeSpeakingInterviewMechanic,
        ]);
    });

    it('keeps regular mechanics in their original order', () => {
        const result = sortExamMechanicsForDropdown([grammarMechanic, listeningMechanic]);
        expect(result).toStrictEqual([grammarMechanic, listeningMechanic]);
    });

    it('keeps only speaking mechanics sorted when there are no regular ones', () => {
        const result = sortExamMechanicsForDropdown([fakeSpeakingInterviewMechanic, fakeSpeakingQuestionsMechanic]);
        expect(result).toStrictEqual([fakeSpeakingQuestionsMechanic, fakeSpeakingInterviewMechanic]);
    });

    it('does not mutate the input list', () => {
        const input = [fakeSpeakingInterviewMechanic, listeningMechanic, fakeSpeakingQuestionsMechanic];
        const copy = [...input];
        sortExamMechanicsForDropdown(input);
        expect(input).toStrictEqual(copy);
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

describe('buildMonologueContext', () => {
    it('builds SPEAKING context with description and imageUrls', () => {
        expect(
            JSON.parse(buildMonologueContext('<p>описание</p>', ['/image/files/aaa', '/image/files/bbb'])),
        ).toStrictEqual({
            type: 'SPEAKING',
            description: '<p>описание</p>',
            imageUrls: ['/image/files/aaa', '/image/files/bbb'],
        });
    });

    it('omits imageUrls when there are no images (ОГЭ-монолог)', () => {
        expect(JSON.parse(buildMonologueContext('<p>описание</p>', []))).toStrictEqual({
            type: 'SPEAKING',
            description: '<p>описание</p>',
        });
    });

    it('drops blank image URLs', () => {
        expect(JSON.parse(buildMonologueContext('<p>описание</p>', ['  ', '/image/files/aaa', '']))).toStrictEqual({
            type: 'SPEAKING',
            description: '<p>описание</p>',
            imageUrls: ['/image/files/aaa'],
        });
    });
});

describe('buildManualTextContext', () => {
    it('builds SPEAKING context with plain description only (legacy data)', () => {
        expect(JSON.parse(buildManualTextContext('  Imagine that you are preparing a project...  '))).toStrictEqual({
            type: 'SPEAKING',
            description: 'Imagine that you are preparing a project...',
        });
    });

    it('keeps rich HTML description as is', () => {
        const html = '<p>Imagine that you are preparing a project...</p><p>Second paragraph.</p>';
        expect(JSON.parse(buildManualTextContext(html))).toStrictEqual({
            type: 'SPEAKING',
            description: html,
        });
    });
});

describe('buildEssayContext', () => {
    it('builds ESSAY context with two descriptions and ordered images', () => {
        expect(
            JSON.parse(buildEssayContext('описание таблицы', 'описание графика', ['/image/files/ccc', '/image/files/ddd'])),
        ).toStrictEqual({
            type: 'ESSAY',
            tableDescription: 'описание таблицы',
            chartDescription: 'описание графика',
            imageUrls: ['/image/files/ccc', '/image/files/ddd'],
        });
    });

    it('drops blank image URLs', () => {
        expect(JSON.parse(buildEssayContext('т', 'г', ['', '  ', '/image/files/ccc']))).toStrictEqual({
            type: 'ESSAY',
            tableDescription: 'т',
            chartDescription: 'г',
            imageUrls: ['/image/files/ccc'],
        });
    });
});

describe('isManualTextMechanic', () => {
    it('returns true only for reading aloud and personal letter', () => {
        expect(isManualTextMechanic('READING_ALOUD')).toStrictEqual(true);
        expect(isManualTextMechanic('PERSONAL_LETTER')).toStrictEqual(true);
        expect(isManualTextMechanic('SPEAKING_MONOLOGUE')).toStrictEqual(false);
        expect(isManualTextMechanic('ESSAY')).toStrictEqual(false);
    });
});

describe('monologue images helpers', () => {
    it('images required only when format_rules.images.required is true', () => {
        expect(monologueImagesRequired(speakingMonologueRules)).toBe(true);
        expect(monologueImagesRequired(ogeSpeakingMonologueRules)).toBe(false);
        expect(monologueImagesRequired(null)).toBe(false);
    });

    it('images count comes from format_rules.images.count', () => {
        expect(monologueImagesCount(speakingMonologueRules)).toBe(2);
        expect(monologueImagesCount(ogeSpeakingMonologueRules)).toBe(0);
        expect(monologueImagesCount(null)).toBe(0);
    });
});
