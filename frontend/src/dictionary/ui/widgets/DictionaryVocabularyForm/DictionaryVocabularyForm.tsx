import { useMemo, useState } from 'react';

import { AuthService } from '@/auth/services/AuthService.ts';
import { extractErrorMessage } from '@/core/api/utils/errors';
import { DictionaryService } from '@/dictionary/services';
import type { DictionaryVocabularyFormProps } from '@/dictionary/types';
import { splitVocabularyLines } from '@/dictionary/utils';
import { useTeacherStudents } from '@/teacher/hooks';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';

import styles from './DictionaryVocabularyForm.module.scss';

// Форма словарика (только учитель): два блока — «Новые слова» (голубой) и
// «Произношение» (зелёный) — два отдельных словаря, строки между ними не сопоставляются.
// Ввод — чистый текст: каждая строка textarea → строка словарика, переносы сохраняются.
// Пустой блок не сохраняется; при пустых обоих сохранять нечего.
export function DictionaryVocabularyForm({ lessonId }: DictionaryVocabularyFormProps) {
    const { students, isLoading: isLoadingStudents } = useTeacherStudents();
    const [newWords, setNewWords] = useState('');
    const [pronunciation, setPronunciation] = useState('');
    const [studentId, setStudentId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [createdTitles, setCreatedTitles] = useState<string[] | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const studentOptions = useMemo(
        () => students.map((student) => ({
            value: String(student.id),
            label: [student.firstName, student.lastName].filter(Boolean).join(' ') || student.userName,
        })),
        [students],
    );

    const newWordsLines = splitVocabularyLines(newWords);
    const pronunciationLines = splitVocabularyLines(pronunciation);
    const canSubmit = studentId !== null
        && (newWordsLines.length > 0 || pronunciationLines.length > 0)
        && !isSubmitting;

    if (!AuthService.hasTeacherAccess()) {
        return null;
    }

    const handleSave = async () => {
        if (!canSubmit) {
            return;
        }
        setError(null);
        setCreatedTitles(null);
        setIsSubmitting(true);
        try {
            const created = await DictionaryService.createVocabularies({
                lessonId,
                studentId: Number(studentId),
                newWords: newWordsLines,
                pronunciations: pronunciationLines,
            });
            setCreatedTitles(created.map((vocabulary) => vocabulary.title));
        } catch (e) {
            setError(extractErrorMessage(e as Error));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className={styles.section}>
            <h2 className={styles.title}>Словарик</h2>
            <div className={styles.blocks}>
                <div className={styles.blockWords}>
                    <BaseInputTextarea
                        label="Новые слова"
                        value={newWords}
                        onChange={(e) => setNewWords(e.target.value)}
                        placeholder="Одна строка — одно слово или фраза"
                        rows={6}
                        disabled={isSubmitting}
                    />
                </div>
                <div className={styles.blockPronunciation}>
                    <BaseInputTextarea
                        label="Произношение"
                        value={pronunciation}
                        onChange={(e) => setPronunciation(e.target.value)}
                        placeholder="Одна строка — произношение"
                        rows={6}
                        disabled={isSubmitting}
                    />
                </div>
            </div>
            <div className={styles.row}>
                <BaseSelectSingle
                    label="Ученик"
                    isRequired
                    options={studentOptions}
                    value={studentId}
                    onChange={setStudentId}
                    placeholder="Выберите ученика"
                    isSearchable
                    isDisabled={isSubmitting || isLoadingStudents}
                    className={styles.studentSelect}
                />
                <button
                    type="button"
                    className={styles.submit}
                    disabled={!canSubmit}
                    onClick={handleSave}
                >
                    {isSubmitting ? 'Сохраняем…' : 'Сохранить'}
                </button>
            </div>
            {createdTitles && (
                <p className={styles.success}>Сохранено: {createdTitles.join('; ')}</p>
            )}
            {error && <p className={styles.error}>{error}</p>}
        </section>
    );
}
