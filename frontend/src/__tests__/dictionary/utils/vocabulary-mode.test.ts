import { VocabularyMode } from '@/dictionary/types';
import { parseVocabularyModeSearchParam } from '@/dictionary/utils';

describe('parseVocabularyModeSearchParam', () => {
    it('parses a valid mode from the url', () => {
        expect(parseVocabularyModeSearchParam('NEW_WORDS')).toStrictEqual(VocabularyMode.NEW_WORDS);
        expect(parseVocabularyModeSearchParam('PRONUNCIATION')).toStrictEqual(VocabularyMode.PRONUNCIATION);
    });

    it('drops missing, empty and non-string values', () => {
        expect(parseVocabularyModeSearchParam(undefined)).toStrictEqual(undefined);
        expect(parseVocabularyModeSearchParam('')).toStrictEqual(undefined);
        expect(parseVocabularyModeSearchParam('new_words')).toStrictEqual(undefined);
        expect(parseVocabularyModeSearchParam(5)).toStrictEqual(undefined);
    });
});
