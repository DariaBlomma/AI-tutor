package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyWordCount;

import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;

/** Агрегаты списков словарей в виде карт «id словаря → значение»; общие для списков учителя и ученика. */
final class VocabularyAggregates {

    private VocabularyAggregates() {
    }

    /** Число слов по словарям; словарь без слов в карту не попадает — берите 0 по умолчанию. */
    static Map<Long, Long> wordCountsById(Collection<VocabularyWordCount> counts) {
        return counts.stream()
                .collect(Collectors.toMap(VocabularyWordCount::getVocabularyId, VocabularyWordCount::getWordCount));
    }
}
