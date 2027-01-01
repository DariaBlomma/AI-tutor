import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import type { DictionaryTrainingAnswerProps } from '@/dictionary/types';
import { DICTIONARY_REVEAL_MS } from '@/dictionary/utils';

import styles from './DictionaryTrainingAnswer.module.scss';

// Поле печатного ответа («Новые слова»): инпут и кнопка «Проверить» — ответ сохраняется на сервере
// и показывается верность (зелёный/красный, как на экране прохождения задания); при ошибке под
// вводом — правильное слово, введённое слово остаётся в поле. Дальше — как в мэтчинге: результат
// показывается секунду с небольшим, следующее слово открывается само, «Далее» на это время
// заблокирована, Enter ничего не делает. Пустой ввод не считается ответом. Ошибка сохранения —
// автоперехода нет: слово остаётся, можно поправить и проверить снова.
export function DictionaryTrainingAnswer({ isDisabled, result, onCheck, onNext }: DictionaryTrainingAnswerProps) {
    const [answer, setAnswer] = useState('');
    const isChecked = result !== null;

    useEffect(() => {
        if (!isChecked) {
            return;
        }
        const timer = setTimeout(onNext, DICTIONARY_REVEAL_MS);
        return () => clearTimeout(timer);
    }, [isChecked, onNext]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isDisabled || isChecked) {
            return;
        }
        const value = answer.trim();
        if (value === '') {
            return;
        }
        onCheck(value);
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit} autoComplete="off">
            <div className={styles.row}>
                <BaseInputText
                    autoFocus
                    placeholder="Введите слово"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    disabled={isDisabled || isChecked}
                    variant="full"
                    error={result?.isCorrect === false ? 'Неверно' : undefined}
                />
                <BaseButton type="submit" disabled={isDisabled || isChecked}>
                    {isChecked ? 'Далее' : 'Проверить'}
                </BaseButton>
            </div>
            {result?.isCorrect === false && result.correctAnswer !== null && (
                <p className={styles.correctAnswer} role="alert">
                    Правильный ответ: {result.correctAnswer}
                </p>
            )}
        </form>
    );
}
