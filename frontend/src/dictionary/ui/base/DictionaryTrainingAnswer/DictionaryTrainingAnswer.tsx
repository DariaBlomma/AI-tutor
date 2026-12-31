import { useState } from 'react';
import type { FormEvent } from 'react';

import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import type { DictionaryTrainingAnswerProps } from '@/dictionary/types';

import styles from './DictionaryTrainingAnswer.module.scss';

// Поле печатного ответа («Новые слова»): инпут и кнопка «Проверить» — ответ сохраняется на сервере
// и показывается верность (зелёный/красный, как на экране прохождения задания); при ошибке под
// вводом — правильное слово. Кнопка меняется на «Далее»: открывает следующее слово. Пустой ввод
// не считается ответом. Enter тоже отправляет.
export function DictionaryTrainingAnswer({ isDisabled, result, onCheck, onNext }: DictionaryTrainingAnswerProps) {
    const [answer, setAnswer] = useState('');
    const isChecked = result !== null;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isDisabled) {
            return;
        }
        if (isChecked) {
            // Введённое слово остаётся в поле до «Далее» — чтобы сверить с правильным ответом.
            onNext();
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
                <BaseButton type="submit" disabled={isDisabled}>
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
