import { AllTensesTheory } from '@/grammar/ui/base/AllTensesTheory/AllTensesTheory.tsx';
import { getLessonById } from '@/lesson/utils';
import { LessonView } from '@/lesson/ui/views/LessonView/LessonView.tsx';

import styles from './LessonAllTensesView.module.scss';

// Урок 1 курса «A2+ — B1» (словарь lesson/data/courses.ts). Первый шаг — та же схема времён,
// что на странице «Грамматика → Все времена»: один и тот же блок AllTensesTheory, картинка
// одна — в grammar/assets. Дальше урок дополняется шагами (текст, вопросы, задания из банка).
export function LessonAllTensesView() {
    const lesson = getLessonById('lesson-1-all-tenses');

    return (
        <LessonView title={lesson?.title ?? 'Урок 1'}>
            <AllTensesTheory />
            <p className={styles.placeholder}>Остальные шаги урока появятся следующим шагом.</p>
        </LessonView>
    );
}
