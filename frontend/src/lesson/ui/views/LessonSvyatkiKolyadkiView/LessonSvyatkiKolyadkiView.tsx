import { GrammarGapTextExercise } from '@/grammar/ui/widgets/GrammarGapTextExercise/GrammarGapTextExercise.tsx';
import {
    LESSON_3_CONTENT,
    LESSON_3_GAPS,
    LESSON_3_SPEAKING_QUESTIONS,
} from '@/lesson/data';
import type { LessonSvyatkiKolyadkiViewProps } from '@/lesson/types';
import { LessonSection } from '@/lesson/ui/base/LessonSection/LessonSection.tsx';
import { LessonSpeakingBlock } from '@/lesson/ui/base/LessonSpeakingBlock/LessonSpeakingBlock.tsx';
import { DictionaryVocabularyForm } from '@/dictionary/ui/widgets/DictionaryVocabularyForm/DictionaryVocabularyForm.tsx';
import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';

// Урок 3 курса ЕГЭ «New Year Holidays: The Russian "Boxing Day": Svyatki and Kolyadki».
// Новогоднее оформление (isFestive: снежинки и сине-голубые тона) — пока ставится вручную.
// Упражнение «текст с пропусками» только с глагольными пропусками (банка слов нет)
// с автопроверкой — переиспользуемый блок грамматики. Внизу — форма словарика (учитель).
export function LessonSvyatkiKolyadkiView({ lesson, courseId }: LessonSvyatkiKolyadkiViewProps) {
    return (
        <LessonLayout title={lesson.title} isFestive>
            <LessonSection title="Mixed Tenses Review">
                <GrammarGapTextExercise content={LESSON_3_CONTENT} gaps={LESSON_3_GAPS} />
            </LessonSection>
            <LessonSection title="Speaking">
                <LessonSpeakingBlock questions={LESSON_3_SPEAKING_QUESTIONS} />
            </LessonSection>
            {/* Форма словарика — всегда в конце урока (правило: остаётся на любом уроке). */}
            <DictionaryVocabularyForm lessonId={lesson.id} courseId={courseId} />
        </LessonLayout>
    );
}
