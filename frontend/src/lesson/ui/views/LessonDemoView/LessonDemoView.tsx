import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';

import styles from './LessonDemoView.module.scss';

// Тестовый урок (словарь lesson/data/courses.ts): контент — статичная вёрстка.
// Пока каркас: секции теории, текста для чтения и вопросов добавит следующий шаг.
export function LessonDemoView() {
    return (
        <LessonLayout title="Present Simple">
            <p className={styles.placeholder}>
                Урок в разработке: здесь появятся теория, текст для чтения и задания из банка.
            </p>
        </LessonLayout>
    );
}
