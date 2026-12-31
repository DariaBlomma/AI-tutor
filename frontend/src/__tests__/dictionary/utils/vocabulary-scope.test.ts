import { VocabularyScope } from '@/dictionary/types';
import { parseVocabularyScopeSearchParam, toScopeFilter } from '@/dictionary/utils';

describe('toScopeFilter', () => {
    it('maps a scope value to itself', () => {
        expect(toScopeFilter(VocabularyScope.SHARED)).toStrictEqual(VocabularyScope.SHARED);
        expect(toScopeFilter(VocabularyScope.INDIVIDUAL)).toStrictEqual(VocabularyScope.INDIVIDUAL);
    });

    it('maps the all value and unknown strings to undefined', () => {
        expect(toScopeFilter('')).toStrictEqual(undefined);
        expect(toScopeFilter('shared')).toStrictEqual(undefined);
    });
});

describe('parseVocabularyScopeSearchParam', () => {
    it('parses a valid scope from the url', () => {
        expect(parseVocabularyScopeSearchParam('SHARED')).toStrictEqual(VocabularyScope.SHARED);
        expect(parseVocabularyScopeSearchParam('INDIVIDUAL')).toStrictEqual(VocabularyScope.INDIVIDUAL);
    });

    it('drops missing, empty and non-string values', () => {
        expect(parseVocabularyScopeSearchParam(undefined)).toStrictEqual(undefined);
        expect(parseVocabularyScopeSearchParam('')).toStrictEqual(undefined);
        expect(parseVocabularyScopeSearchParam(5)).toStrictEqual(undefined);
    });
});
