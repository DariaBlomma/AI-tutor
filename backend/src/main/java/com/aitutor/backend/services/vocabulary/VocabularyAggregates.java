package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyWordCount;
import com.aitutor.backend.repositories.vocabulary.VocabularyWordRepository.VocabularyDueCount;

import java.util.Collection;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Агрегаты списков словарей в виде карт «id словаря → значение»; общие для списков учителя и ученика. */
final class VocabularyAggregates {

    private VocabularyAggregates() {
    }

    /** Число слов по словарям; словарь без слов в карту не попадает — берите 0 по умолчанию. */
    static Map<Long, Long> wordCountsById(Collection<VocabularyWordCount> counts) {
        return countsById(counts, VocabularyWordCount::getVocabularyId, VocabularyWordCount::getWordCount);
    }

    /** Число слов с наступившим сроком по словарям; словарь без таких слов в карту не попадает. */
    static Map<Long, Long> dueCountsById(Collection<VocabularyDueCount> counts) {
        return countsById(counts, VocabularyDueCount::getVocabularyId, VocabularyDueCount::getDueCount);
    }

    private static <T> Map<Long, Long> countsById(Collection<T> rows, Function<T, Long> idGetter,
                                                  Function<T, Long> countGetter) {
        return rows.stream().collect(Collectors.toMap(idGetter, countGetter));
    }
}
