import { AuthService } from '@/auth/services/AuthService.ts';
import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import type { DictionaryVocabularyFormProps } from '@/dictionary/types';
import { useLessonVocabularyForm } from '@/dictionary/hooks';
import { DictionaryWordsFields } from '@/dictionary/ui/base/DictionaryWordsFields/DictionaryWordsFields.tsx';

import styles from './DictionaryVocabularyForm.module.scss';

// Короткая форма словарика на странице урока (только учитель): два блока — «Новые слова» (голубой)
// и «Произношение» (зелёный) — по три textarea в каждом; на широком экране все шесть полей в один
// ряд, уже — двумя рядами по три. Один ученик на оба блока, ученики — из курса урока; название —
// автотитул. Пустой блок не сохраняется; при пустых обоих сохранять нечего.
export function DictionaryVocabularyForm({ lessonId, courseId }: DictionaryVocabularyFormProps) {
    const form = useLessonVocabularyForm(lessonId, courseId);

    if (!AuthService.hasTeacherAccess()) {
        return null;
    }

    return (
        <section className={styles.section}>
            <h2 className={styles.title}>Словарик</h2>
            <div className={styles.blocks}>
                <div className={`${styles.block} ${styles.blockWords}`}>
                    <h3 className={styles.blockTitle}>Новые слова</h3>
                    <DictionaryWordsFields value={form.newWords.value} error={form.newWords.error} onChange={form.newWords.set} />
                </div>
                <div className={`${styles.block} ${styles.blockPronunciation}`}>
                    <h3 className={styles.blockTitle}>Произношение</h3>
                    <DictionaryWordsFields
                        value={form.pronunciation.value}
                        error={form.pronunciation.error}
                        onChange={form.pronunciation.set}
                    />
                </div>
            </div>
            <div className={styles.row}>
                <BaseSelectSingle
                    label="Ученик"
                    isRequired
                    ariaLabel="Ученик"
                    options={form.studentOptions}
                    value={form.studentId}
                    onChange={form.setStudentId}
                    placeholder="Выберите ученика"
                    isSearchable
                    isDisabled={form.isSaving || form.isStudentsLoading}
                    className={styles.studentSelect}
                />
                <BaseButton onClick={() => void form.handleSave()} disabled={form.isSaving}>
                    {form.isSaving ? 'Сохраняем…' : 'Сохранить'}
                </BaseButton>
            </div>
            {form.error && <p className={styles.error}>{form.error}</p>}
            {form.savedTitles && (
                <p className={styles.success}>Сохранено: {form.savedTitles.join('; ')}</p>
            )}
        </section>
    );
}
