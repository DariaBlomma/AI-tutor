import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel.tsx';
import type { DictionaryWordsFieldsProps } from '@/dictionary/types';
import { countVocabularyLines } from '@/dictionary/utils';

import styles from './DictionaryWordsFields.module.scss';

// Три textarea содержимого словаря в один ряд: слова, транскрипции, переводы — строка N каждого
// поля = строка N словаря. Раскладка ряда устойчива к переносу подписи: ячейка поля — сетка
// «подпись / инпут / счётчик», высота ряда берётся по самому высокому элементу, растягивание
// мышью сохраняется. BaseInputTextarea без className: он затирает внутренний класс стилей
// (textarea теряет подложку и становится белой), высота задаётся селектором .cell textarea.
export function DictionaryWordsFields({ value, error, onChange }: DictionaryWordsFieldsProps) {
    return (
        <div className={styles.fields}>
            <div className={styles.grid}>
                <div className={styles.cell}>
                    <FormFieldLabel label="Слова / фразы (EN)" isRequired className={styles.label} />
                    <BaseInputTextarea
                        value={value.wordsText}
                        onChange={(e) => onChange({ wordsText: e.target.value })}
                        placeholder="Одна строка — одно слово или фраза"
                        rows={8}
                    />
                    <span className={styles.counter}>Строк: {countVocabularyLines(value.wordsText)}</span>
                </div>
                <div className={styles.cell}>
                    <FormFieldLabel label="Транскрипции" isRequired className={styles.label} />
                    <BaseInputTextarea
                        value={value.transcriptionText}
                        onChange={(e) => onChange({ transcriptionText: e.target.value })}
                        placeholder="[biː fɒnd ɒv]"
                        rows={8}
                    />
                    <span className={styles.counter}>Строк: {countVocabularyLines(value.transcriptionText)}</span>
                </div>
                <div className={styles.cell}>
                    <FormFieldLabel label="Переводы (RU)" isRequired className={styles.label} />
                    <BaseInputTextarea
                        value={value.translationText}
                        onChange={(e) => onChange({ translationText: e.target.value })}
                        placeholder="питать слабость к"
                        rows={8}
                    />
                    <span className={styles.counter}>Строк: {countVocabularyLines(value.translationText)}</span>
                </div>
            </div>
            {error && <p className={styles.error}>{error}</p>}
        </div>
    );
}
