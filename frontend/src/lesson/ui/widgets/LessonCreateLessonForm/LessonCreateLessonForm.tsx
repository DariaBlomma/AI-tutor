import { useState } from 'react';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { LessonCatalogService } from '@/lesson/services';
import type { LessonCreateLessonFormProps } from '@/lesson/types';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { BaseSelectMultiCreatable } from '@/shared/ui-kit/BaseSelectMultiCreatable/BaseSelectMultiCreatable.tsx';
import { CEFR_LEVEL_OPTIONS } from '@/shared/data';
import { useTaskRefs } from '@/task/hooks';

import styles from './LessonCreateLessonForm.module.scss';

const TITLE_MAX_LENGTH = 200;

// Форма создания урока на странице курса (только учитель). Уровни CEFR — мультиселект
// (1–2, как у заданий), лексические темы и грамматические типы — те же справочники
// задания, с созданием на лету (BaseSelectMultiCreatable). Порядок урока — автоматически.
export function LessonCreateLessonForm({ course, onCreated }: LessonCreateLessonFormProps) {
    const refs = useTaskRefs();
    const [title, setTitle] = useState('');
    const [levels, setLevels] = useState<string[]>([]);
    const [topicIds, setTopicIds] = useState<number[]>([]);
    const [grammarTypeIds, setGrammarTypeIds] = useState<number[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isSubmitDisabled = refs.isLoading
        || isSubmitting
        || title.trim() === ''
        || levels.length === 0
        || levels.length > 2;

    const handleSubmit = async () => {
        setError(null);
        setIsSubmitting(true);
        try {
            await LessonCatalogService.createLesson({
                courseId: course.id,
                title: title.trim(),
                levels,
                topicIds,
                taskTypeIds: grammarTypeIds,
            });
            setTitle('');
            setLevels([]);
            setTopicIds([]);
            setGrammarTypeIds([]);
            onCreated();
        } catch (e) {
            setError(extractErrorMessage(e as Error));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className={styles.form}>
            <h2 className={styles.title}>Добавить урок</h2>
            <div className={styles.fields}>
                <BaseInputText
                    label="Название урока"
                    isRequired
                    value={title}
                    maxLength={TITLE_MAX_LENGTH}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Lesson 2. Present Continuous"
                />
                <BaseSelectMulti
                    label="Уровни языка"
                    isRequired
                    options={CEFR_LEVEL_OPTIONS}
                    value={levels}
                    onChange={setLevels}
                    placeholder="Выберите уровни (1–2)"
                    maxVisibleChips={2}
                />
                <BaseSelectMultiCreatable
                    label="Лексические темы"
                    options={refs.topics.map((t) => ({ value: String(t.id), label: t.name }))}
                    value={topicIds.map(String)}
                    onChange={(ids) => setTopicIds(ids.map(Number))}
                    placeholder="Выберите темы или введите новую"
                    isClearable
                    createLabel="тему"
                    onCreate={(name) => refs.createTopic(name).then((created) => (created ? String(created.id) : null))}
                />
                <BaseSelectMultiCreatable
                    label="Грамматические типы"
                    options={refs.grammarTypes.map((g) => ({ value: String(g.id), label: g.name }))}
                    value={grammarTypeIds.map(String)}
                    onChange={(ids) => setGrammarTypeIds(ids.map(Number))}
                    placeholder="Выберите типы или введите новый"
                    isClearable
                    createLabel="грамматический тип"
                    onCreate={(name) => refs.createGrammarType(name).then((created) => (created ? String(created.id) : null))}
                />
            </div>
            {error && <div className={styles.error}>{error}</div>}
            <button
                type="button"
                className={styles.submit}
                disabled={isSubmitDisabled}
                onClick={handleSubmit}
            >
                {isSubmitting ? 'Создаём…' : 'Создать урок'}
            </button>
        </section>
    );
}
