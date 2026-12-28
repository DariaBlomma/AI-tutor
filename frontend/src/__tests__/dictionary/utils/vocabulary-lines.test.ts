import { splitVocabularyLines } from '@/dictionary/utils';

describe('splitVocabularyLines', () => {
    it('splits textarea content into trimmed non-empty lines', () => {
        expect(splitVocabularyLines('believe\n make up \n\n\nhealthy')).toStrictEqual([
            'believe',
            'make up',
            'healthy',
        ]);
    });

    it('normalizes windows line endings', () => {
        expect(splitVocabularyLines('believe\r\nmake up')).toStrictEqual(['believe', 'make up']);
    });

    it('keeps multi-word phrases as single entries', () => {
        expect(splitVocabularyLines('look forward to')).toStrictEqual(['look forward to']);
    });

    it('returns empty list for blank content', () => {
        expect(splitVocabularyLines('   \n \n')).toStrictEqual([]);
    });
});
