import { TenseAxis } from '@/grammar/types';
import { GrammarTensesTableExercise } from '@/grammar/ui/widgets/GrammarTensesTableExercise/GrammarTensesTableExercise.tsx';
import { GrammarAllTensesTheory } from '@/grammar/ui/base/GrammarAllTensesTheory/GrammarAllTensesTheory.tsx';
import { GrammarPresentSimpleTheory } from '@/grammar/ui/base/GrammarPresentSimpleTheory/GrammarPresentSimpleTheory.tsx';
import { LESSON_1_INSTRUCTION, LESSON_1_TENSES_ANSWERS, LESSON_1_TENSES_SENTENCES } from '@/lesson/data';
import { LessonSection } from '@/lesson/ui/base/LessonSection/LessonSection.tsx';
import { getLessonById } from '@/lesson/utils';
import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';

// Урок 1 курса «A2+ — B1» (словарь lesson/data/courses.ts). Контент — статичная вёрстка,
// заголовки и инструкция на английском. Part 1 — схема всех времён и Task 1 (распределение
// предложений по настоящим временам, обводка столбца Present); Part 2 — теория Present Simple.
export function LessonAllTensesView() {
    const lesson = getLessonById('lesson-1-all-tenses');

    return (
        <LessonLayout title={lesson?.title ?? 'Lesson 1'}>
            <LessonSection title="Part 1. All Tenses">
                <GrammarAllTensesTheory />
                <GrammarTensesTableExercise
                    instruction={LESSON_1_INSTRUCTION}
                    sentences={LESSON_1_TENSES_SENTENCES}
                    answers={LESSON_1_TENSES_ANSWERS}
                    highlight={{ kind: 'axis', axis: TenseAxis.PRESENT }}
                />
            </LessonSection>
            <LessonSection title="Part 2. Present Simple">
                <GrammarPresentSimpleTheory />
            </LessonSection>
        </LessonLayout>
    );
}
