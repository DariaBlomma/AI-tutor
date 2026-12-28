import { Link } from '@tanstack/react-router';

import type { StudentBrief } from '@/student/types/models';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { studentDisplayName } from '@/shared/utils/studentDisplayName.ts';
import { useTeacherStudents } from '@/teacher/hooks';
import { TeacherStudentsNav } from '@/teacher/ui/widgets/TeacherStudentsNav/TeacherStudentsNav.tsx';

import styles from './TeacherProfilesView.module.scss';

// Таб «Профили» внутри раздела «Ученики»: список учеников (имя, email). Клик — к отчётам
// выбранного ученика (селект раздела синхронизируется через URL ?student=).
export function TeacherProfilesView() {
    const { students, isLoading } = useTeacherStudents();

    return (
        <div className={styles.page}>
            <TeacherStudentsNav />
            <h1 className={styles.title}>Профили</h1>
            {isLoading && <Loader />}
            {!isLoading && students.length === 0 && (
                <p className={styles.empty}>У вас пока нет учеников.</p>
            )}
            <div className={styles.list}>
                {students.map((student) => (
                    <StudentRow key={student.id} student={student} />
                ))}
            </div>
        </div>
    );
}

function StudentRow({ student }: { student: StudentBrief }) {
    return (
        <Link
            to="/teacher/students/reports"
            search={{ student: student.id }}
            className={styles.row}
        >
            <span className={styles.name}>{studentDisplayName(student)}</span>
            <span className={styles.email}>{student.email}</span>
        </Link>
    );
}
