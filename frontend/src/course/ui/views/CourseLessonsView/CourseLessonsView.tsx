import type { CourseLessonsViewProps } from '@/course/types';
import { COURSE_SECTION_TABS } from '@/course/data';
import { LessonLessonItem } from '@/lesson/ui/base/LessonLessonItem/LessonLessonItem.tsx';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';

import styles from './CourseLessonsView.module.scss';

// Таб «Уроки» внутри «Курсов» (учитель): все уроки учителя, сгруппированные по курсам.
// Ссылка на урок ведёт на его страницу по слагу; состав приходит из каталога курсов.
export function CourseLessonsView({ courses }: CourseLessonsViewProps) {
    const groups = courses.filter((course) => course.lessons.length > 0);

    return (
        <div className={styles.page}>
            <SectionTabs items={COURSE_SECTION_TABS} />
            <h1 className={styles.title}>Уроки</h1>
            {groups.length === 0 && <p className={styles.empty}>Пока нет уроков.</p>}
            {groups.map((course) => (
                <section key={course.id} className={styles.group}>
                    <h2 className={styles.groupTitle}>{course.name}</h2>
                    <div className={styles.lessons}>
                        {course.lessons.map((lesson) => (
                            <LessonLessonItem key={lesson.id} lesson={lesson} />
                        ))}
                    </div>
                </section>
            ))}
        </div>
    );
}
