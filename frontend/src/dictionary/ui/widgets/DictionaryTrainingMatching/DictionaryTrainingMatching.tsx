import { useEffect, useState } from 'react';

import type { DictionaryTrainingMatchingProps } from '@/dictionary/types';
import { DICTIONARY_REVEAL_MS } from '@/dictionary/utils';

import styles from './DictionaryTrainingMatching.module.scss';

// Вопрос мэтчинга знакомства («Новые слова»): перевод и четыре карточки английских слов из словаря.
// Одна попытка на вопрос: выбор сразу показывает верную карточку (неверный выбор — красным),
// результат нигде не сохраняется — это только знакомство перед вписыванием. Через секунду с
// небольшим вопрос закрывается сам.
export function DictionaryTrainingMatching({ prompt, options, onAnswered }: DictionaryTrainingMatchingProps) {
    const [pickedKey, setPickedKey] = useState<string | null>(null);
    const isRevealed = pickedKey !== null;

    useEffect(() => {
        if (!isRevealed) {
            return;
        }
        const timer = setTimeout(onAnswered, DICTIONARY_REVEAL_MS);
        return () => clearTimeout(timer);
    }, [isRevealed, onAnswered]);

    return (
        <div className={styles.matching}>
            <p className={styles.prompt}>{prompt}</p>
            <p className={styles.hint}>Выберите английское слово</p>
            <div className={styles.options}>
                {options.map((option) => (
                    <button
                        key={option.key}
                        type="button"
                        disabled={isRevealed}
                        className={[
                            styles.option,
                            isRevealed && option.isCorrect ? styles.correct : '',
                            isRevealed && !option.isCorrect && pickedKey === option.key ? styles.incorrect : '',
                        ].join(' ')}
                        onClick={() => setPickedKey(option.key)}
                    >
                        {option.word}
                    </button>
                ))}
            </div>
        </div>
    );
}
