import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { BaseIconButton } from '@/shared/ui-kit/BaseIconButton/BaseIconButton.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { IconTrash } from '@/shared/icons';
import type { DictionaryWordRow, DictionaryWordsRowsProps } from '@/dictionary/types';

import styles from './DictionaryWordsRows.module.scss';

// Построчное редактирование словаря: каждое слово в своей строке — три поля и корзина.
// id строки привязывает её к записи словаря: правка полей обновляет запись и сохраняет прогресс
// учеников, удалённая строка уходит физически (прогресс и ответы по слову тоже). «+ Добавить
// слово» дописывает пустую строку — новое слово. Данные и валидация — у вызывающей стороны.
export function DictionaryWordsRows({ rows, error, onChange }: DictionaryWordsRowsProps) {
    const updateRow = (index: number, patch: Partial<DictionaryWordRow>) => {
        onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
    };
    const removeRow = (index: number) => {
        onChange(rows.filter((_, i) => i !== index));
    };
    const addRow = () => {
        onChange([...rows, { id: null, word: '', transcription: '', translation: '' }]);
    };

    return (
        <div className={styles.list}>
            <div className={styles.head} aria-hidden="true">
                <span>Слово / фраза (EN)</span>
                <span>Транскрипция</span>
                <span>Перевод (RU)</span>
                <span />
            </div>
            {rows.map((row, index) => (
                <div className={styles.row} key={row.id ?? `new-${index}`}>
                    <div className={styles.cell}>
                        <span className={styles.fieldLabel}>Слово / фраза (EN)</span>
                        <BaseInputText
                            value={row.word}
                            onChange={(e) => updateRow(index, { word: e.target.value })}
                            placeholder="believe"
                            aria-label={`Слово, строка ${index + 1}`}
                        />
                    </div>
                    <div className={styles.cell}>
                        <span className={styles.fieldLabel}>Транскрипция</span>
                        <BaseInputText
                            value={row.transcription}
                            onChange={(e) => updateRow(index, { transcription: e.target.value })}
                            placeholder="[bɪˈliːv]"
                            aria-label={`Транскрипция, строка ${index + 1}`}
                        />
                    </div>
                    <div className={styles.cell}>
                        <span className={styles.fieldLabel}>Перевод (RU)</span>
                        <BaseInputText
                            value={row.translation}
                            onChange={(e) => updateRow(index, { translation: e.target.value })}
                            placeholder="верить"
                            aria-label={`Перевод, строка ${index + 1}`}
                        />
                    </div>
                    <div className={styles.cell}>
                        <span className={styles.fieldLabel} aria-hidden="true" />
                        <BaseIconButton
                            label={`Удалить строку ${index + 1}`}
                            isDanger
                            onClick={() => removeRow(index)}
                        >
                            <IconTrash width={14} height={14} />
                        </BaseIconButton>
                    </div>
                </div>
            ))}
            <div className={styles.footer}>
                <BaseButton variant="outline" onClick={addRow}>
                    + Добавить слово
                </BaseButton>
            </div>
            {error && <p className={styles.error}>{error}</p>}
            <div className={styles.warning}>
                <p>
                    ⚠ Правка строки меняет слово — прогресс учеников сохраняется.
                    Новая строка — новое слово.
                </p>
                <p>
                    Удаление строки физически убирает слово вместе с прогрессом и ответами учеников.
                    Новые строки лучше дописывать в конец списка.
                </p>
            </div>
        </div>
    );
}
