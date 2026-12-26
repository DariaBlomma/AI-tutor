import { TenseAxis } from '@/grammar/types';
import { TensesTable } from '@/grammar/ui/base/TensesTable/TensesTable.tsx';
import { AllTensesTheory } from '@/grammar/ui/base/AllTensesTheory/AllTensesTheory.tsx';
import { getLessonById } from '@/lesson/utils';
import { LessonView } from '@/lesson/ui/views/LessonView/LessonView.tsx';

import styles from './LessonAllTensesView.module.scss';

// Урок 1 курса «A2+ — B1» (словарь lesson/data/courses.ts). Шаги: схема времён (картинка
// из grammar/assets) и таблица времён — блок грамматики с контрастной подсветкой столбца
// Present (средняя колонка). Дальше урок дополняется шагами (текст, вопросы, задания из банка).
export function LessonAllTensesView() {
    const lesson = getLessonById('lesson-1-all-tenses');

    return (
        <LessonView title={lesson?.title ?? 'Урок 1'}>
            <AllTensesTheory />
            <TensesTable highlight={{ kind: 'axis', axis: TenseAxis.PRESENT }} />
            <p className={styles.placeholder}>Остальные шаги урока появятся следующим шагом.</p>
        </LessonView>
    );
}
