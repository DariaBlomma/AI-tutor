import { TenseAxis } from '@/grammar/types';
import { GrammarTensesTableExercise } from '@/grammar/ui/widgets/GrammarTensesTableExercise/GrammarTensesTableExercise.tsx';
import { GrammarAllTensesTheory } from '@/grammar/ui/base/GrammarAllTensesTheory/GrammarAllTensesTheory.tsx';
import { LESSON_1_INSTRUCTION, LESSON_1_TENSES_ANSWERS, LESSON_1_TENSES_SENTENCES } from '@/lesson/data';
import { LessonSection } from '@/lesson/ui/base/LessonSection/LessonSection.tsx';
import { getLessonById } from '@/lesson/utils';
import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';

// Урок 1 курса «A2+ — B1» (словарь lesson/data/courses.ts). Шаги: схема времён (картинка
// из grammar/assets) и «Задание 1» — таблица времён с предложениями; контрастной обводкой
// выделен столбец Present, проверка ответов — на фронте.
export function LessonAllTensesView() {
    const lesson = getLessonById('lesson-1-all-tenses');

    return (
        <LessonLayout title={lesson?.title ?? 'Урок 1'}>
            <GrammarAllTensesTheory />
            <LessonSection title="Задание 1">
                <GrammarTensesTableExercise
                    instruction={LESSON_1_INSTRUCTION}
                    sentences={LESSON_1_TENSES_SENTENCES}
                    answers={LESSON_1_TENSES_ANSWERS}
                    highlight={{ kind: 'axis', axis: TenseAxis.PRESENT }}
                />
            </LessonSection>
        </LessonLayout>
    );
}
