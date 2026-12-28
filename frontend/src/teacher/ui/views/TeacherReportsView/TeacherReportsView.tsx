import { ReportsTeacherTasks } from '@/reports/ui/widgets/ReportsTeacherTasks/ReportsTeacherTasks.tsx';
import { TeacherStudentsNav } from '@/teacher/ui/widgets/TeacherStudentsNav/TeacherStudentsNav.tsx';

import styles from './TeacherReportsView.module.scss';

// Таб «Отчеты» внутри раздела «Ученики»: назначения и сводка по выбранному ученику.
// Выбор ученика — общий селект навигации раздела (выше табов).
export function TeacherReportsView() {
    return (
        <div className={styles.page}>
            <TeacherStudentsNav />
            <ReportsTeacherTasks />
        </div>
    );
}
