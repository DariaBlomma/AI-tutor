import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { LessonEditorAddButton } from '@/lesson/ui/base/LessonEditorAddButton/LessonEditorAddButton.tsx';
import { LessonEditorRow } from '@/lesson/ui/base/LessonEditorRow/LessonEditorRow.tsx';
import type { LessonWordBankSectionEditorProps } from '@/lesson/types';

import styles from './LessonWordBankSectionEditor.module.scss';

// Редактор секции «Банк слов»: инструкция + записи (слово / транскрипция / перевод)
// + флаг sticky-закрепления (isPinned, как в уроке 2).
export function LessonWordBankSectionEditor({ section, onChange }: LessonWordBankSectionEditorProps) {
    const updateEntry = (index: number, patch: Partial<{ word: string; transcription: string; translation: string }>) => {
        onChange({
            ...section,
            entries: section.entries.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
        });
    };

    return (
        <div className={styles.list}>
            <BaseInputText
                label="Инструкция к банку"
                isRequired
                value={section.instruction}
                onChange={(e) => onChange({ ...section, instruction: e.target.value })}
                placeholder="Study the words before listening."
            />
            <label className={styles.checkbox}>
                <input
                    type="checkbox"
                    checked={section.isPinned ?? false}
                    onChange={(e) => onChange({ ...section, isPinned: e.target.checked })}
                />
                Закрепить банк сверху (sticky) до конца блока
            </label>
            {section.entries.map((entry, index) => (
                <LessonEditorRow
                    key={index}
                    onRemove={() => onChange({ ...section, entries: section.entries.filter((_, i) => i !== index) })}
                >
                    <BaseInputText
                        label={`Слово ${index + 1}`}
                        isRequired
                        value={entry.word}
                        onChange={(e) => updateEntry(index, { word: e.target.value })}
                        placeholder="exchange"
                    />
                    <BaseInputText
                        label="Транскрипция (необязательно)"
                        value={entry.transcription ?? ''}
                        onChange={(e) => updateEntry(index, { transcription: e.target.value })}
                        placeholder="/ɪksˈtʃeɪndʒ/"
                    />
                    <BaseInputText
                        label="Перевод (необязательно)"
                        value={entry.translation ?? ''}
                        onChange={(e) => updateEntry(index, { translation: e.target.value })}
                        placeholder="обмениваться"
                    />
                </LessonEditorRow>
            ))}
            <LessonEditorAddButton
                onClick={() => onChange({ ...section, entries: [...section.entries, { word: '', transcription: '', translation: '' }] })}
            >
                + Добавить слово
            </LessonEditorAddButton>
        </div>
    );
}
