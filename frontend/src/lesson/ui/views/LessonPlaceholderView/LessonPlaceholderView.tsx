import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';
import { DictionaryVocabularyForm } from '@/dictionary/ui/widgets/DictionaryVocabularyForm/DictionaryVocabularyForm.tsx';
import type { LessonPlaceholderViewProps } from '@/lesson/types';

import styles from './LessonPlaceholderView.module.scss';

// Страница-заглушка урока из БД, для которого вёрстка ещё не готова (слага нет в карте
// вьюх). Текст на английском — в английских уроках нет русского UI. Форма словарика
// доступна и здесь — иначе новые уроки не дадут добавить слова.
export function LessonPlaceholderView({ lesson, courseId }: LessonPlaceholderViewProps) {
    return (
        <LessonLayout title={lesson.title}>
            <p className={styles.note}>The lesson is in progress — the content is coming soon.</p>
            <DictionaryVocabularyForm lessonId={lesson.id} courseId={courseId} />
        </LessonLayout>
    );
}
