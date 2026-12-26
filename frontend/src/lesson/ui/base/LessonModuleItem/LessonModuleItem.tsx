import { Link } from '@tanstack/react-router';

import type { LessonModuleItemProps } from '@/lesson/types';

import styles from './LessonModuleItem.module.scss';

// Блок модуля на странице курса: название, тема и грамматика чипами, уроки ссылками. Без логики.
export function LessonModuleItem({ lessonModule }: LessonModuleItemProps) {
    return (
        <section className={styles.module}>
            <h2 className={styles.title}>{lessonModule.title}</h2>
            <div className={styles.chips}>
                <span className={styles.chip}>{lessonModule.lexicalTopic}</span>
                <span className={styles.chip}>{lessonModule.grammar}</span>
            </div>
            <ul className={styles.lessons}>
                {lessonModule.lessons.map((lesson) => (
                    <li key={lesson.id}>
                        <Link to="/lessons/$lessonId" params={{ lessonId: lesson.id }} className={styles.lessonLink}>
                            {lesson.title}
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}
