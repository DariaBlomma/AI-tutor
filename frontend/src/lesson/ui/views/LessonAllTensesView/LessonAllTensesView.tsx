import { TenseAxis } from '@/grammar/types';
import { GrammarTensesTableExercise } from '@/grammar/ui/widgets/GrammarTensesTableExercise/GrammarTensesTableExercise.tsx';
import { GrammarGapTextExercise } from '@/grammar/ui/widgets/GrammarGapTextExercise/GrammarGapTextExercise.tsx';
import { GrammarPresentSimpleTheory } from '@/grammar/ui/base/GrammarPresentSimpleTheory/GrammarPresentSimpleTheory.tsx';
import { GrammarToBeTheory } from '@/grammar/ui/base/GrammarToBeTheory/GrammarToBeTheory.tsx';
import allTensesImage from '@/grammar/assets/All_tenses.webp';
import { getTaskIdsForEnvironment } from '@/lesson/utils';
import {
    LESSON_1_INSTRUCTION,
    LESSON_1_READING_BANK,
    LESSON_1_READING_CONTENT,
    LESSON_1_READING_GAPS,
    LESSON_1_SPEAKING_QUESTIONS,
    LESSON_1_TASK_IDS,
    LESSON_1_TENSES_ANSWERS,
    LESSON_1_TENSES_SENTENCES,
} from '@/lesson/data';
import { LessonSection } from '@/lesson/ui/base/LessonSection/LessonSection.tsx';
import { LessonSpeakingBlock } from '@/lesson/ui/base/LessonSpeakingBlock/LessonSpeakingBlock.tsx';
import { LessonTheoryRow } from '@/lesson/ui/base/LessonTheoryRow/LessonTheoryRow.tsx';
import { LessonImage } from '@/lesson/ui/base/LessonImage/LessonImage.tsx';
import newYearLessonImage from '@/lesson/assets/NewYearLesson.webp';
import { LessonTaskCards } from '@/lesson/ui/widgets/LessonTaskCards/LessonTaskCards.tsx';
import { LessonAssignButton } from '@/lesson/ui/widgets/LessonAssignButton/LessonAssignButton.tsx';
import { DictionaryVocabularyForm } from '@/dictionary/ui/widgets/DictionaryVocabularyForm/DictionaryVocabularyForm.tsx';
import type { LessonMeta } from '@/lesson/types';
import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';

interface LessonAllTensesViewProps {
    /** Урок из БД (loader роута): слаг — мост к этой вьюхе, title — из записи. */
    lesson: LessonMeta;
}

// Урок 1 курса «A2+ — B1». Контент — статичная вёрстка, заголовки и инструкции на
// английском. Part 1 — схема всех времён и Task 1 (распределение предложений по настоящим
// временам, обводка столбца Present); Part 2 — теория Present Simple и To be в один ряд,
// ниже — три упражнения из банка; Part 3 — текст «The Great New Year Rush» с пропусками
// двух типов (переиспользуемое упражнение грамматики). Внизу — форма словарика (учитель).
export function LessonAllTensesView({ lesson }: LessonAllTensesViewProps) {
    const lessonTaskIds = getTaskIdsForEnvironment(LESSON_1_TASK_IDS, import.meta.env.PROD);

    return (
        // isFestive — новогоднее оформление; ставится вручную (все три урока новогодние).
        <LessonLayout title={lesson.title} isFestive>
            <LessonAssignButton taskIds={lessonTaskIds} />
            <LessonSection title="Part 1. All Tenses">
                <LessonImage src={allTensesImage} alt="All tenses chart" />
                <GrammarTensesTableExercise
                    instruction={LESSON_1_INSTRUCTION}
                    sentences={LESSON_1_TENSES_SENTENCES}
                    answers={LESSON_1_TENSES_ANSWERS}
                    highlight={{ kind: 'axis', axis: TenseAxis.PRESENT }}
                />
            </LessonSection>
            <LessonSection title="Part 2. Present Simple">
                <LessonTheoryRow>
                    <GrammarPresentSimpleTheory />
                    <GrammarToBeTheory />
                </LessonTheoryRow>
                <LessonTaskCards taskIds={lessonTaskIds} lessonId={lesson.slug} />
            </LessonSection>
            <LessonSection title="Part 3. Reading and Speaking">
                {/* Перед текстом — картинка урока (сжатая WebP-копия, оригинал удалён). */}
                <LessonImage src={newYearLessonImage} alt="New Year decorations: tree, gifts and lights" />
                <GrammarGapTextExercise
                    content={LESSON_1_READING_CONTENT}
                    gaps={LESSON_1_READING_GAPS}
                    bank={LESSON_1_READING_BANK}
                />
                <LessonSpeakingBlock title="Speaking" questions={LESSON_1_SPEAKING_QUESTIONS} />
            </LessonSection>
            <DictionaryVocabularyForm lessonId={lesson.id} />
        </LessonLayout>
    );
}
