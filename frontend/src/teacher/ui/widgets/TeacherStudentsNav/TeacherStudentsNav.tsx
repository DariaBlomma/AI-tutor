import { useLocation, useNavigate, useSearch } from '@tanstack/react-router';

import { studentDisplayName } from '@/shared/utils/studentDisplayName.ts';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { TEACHER_STUDENTS_TABS } from '@/teacher/data';
import { useTeacherStudents } from '@/teacher/hooks';

import styles from './TeacherStudentsNav.module.scss';

// Навигация раздела «Ученики»: выпадающий список ученика (всегда над контентом) + табы
// Отчеты/Профили. Выбранный ученик живёт в URL (?student=) и сохраняется при смене таба.
export function TeacherStudentsNav() {
    const navigate = useNavigate();
    const pathname = useLocation({ select: (location) => location.pathname });
    const { students } = useTeacherStudents();
    const search = useSearch({ strict: false }) as { student?: number };
    const value = search.student !== undefined ? String(search.student) : '';

    const handleStudentChange = (next: string | null) => {
        // Других search-параметров в разделе нет — пишем ?student= напрямую.
        void navigate({
            to: pathname,
            search: { student: next ? Number(next) : undefined },
        });
    };

    return (
        <div className={styles.nav}>
            <BaseSelectSingle
                label="Ученик"
                options={students.map((student) => ({
                    value: String(student.id),
                    label: studentDisplayName(student),
                }))}
                value={value}
                onChange={handleStudentChange}
                placeholder="Все ученики"
                isSearchable
                isClearable
                className={styles.select}
            />
            <SectionTabs items={TEACHER_STUDENTS_TABS} search={search} />
        </div>
    );
}
