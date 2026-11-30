import { useNavigate } from '@tanstack/react-router';
import { AuthService } from '@/auth/services/AuthService';
import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { useCompletedReports } from '@/reports/hooks';
import { ReportsCompletedTable } from '@/reports/ui/base/ReportsCompletedTable/ReportsCompletedTable';
import type { ReportsCompletedTasksProps } from '@/reports/types/ui';
import styles from './ReportsCompletedTasks.module.scss';

/**
 * Секция вкладки «Завершено»: сводка по выполненным заданиям.
 * Обычные — таблица по месяцам с drill-down; Экзамен — заглушка «раздел в разработке».
 */
export function ReportsCompletedTasks({
    studentId = null,
    completedAtFrom = null,
    completedAtTo = null,
    exam,
}: ReportsCompletedTasksProps) {
    const navigate = useNavigate();
    const isTeacher = AuthService.getUserRole() === 'TEACHER';
    const { months, isLoading, isError, reload } = useCompletedReports({
        studentId,
        completedAtFrom,
        completedAtTo,
        exam,
    });

    const handleDateClick = (workId: number) => {
        if (isTeacher && studentId !== null) {
            navigate({
                to: '/teacher/students/$studentId/work/$workId/report',
                params: { studentId: String(studentId), workId: String(workId) },
            });
        } else {
            navigate({
                to: '/student/work/$workId/report',
                params: { workId: String(workId) },
            });
        }
    };

    if (exam) {
        return (
            <div className={styles.placeholder}>
                Раздел в разработке. Здесь будет отображаться прогресс по экзаменационным заданиям.
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className={styles.loading}>
                <Loader />
            </div>
        );
    }

    if (isError) {
        return (
            <div className={styles.error}>
                <div>Ошибка загрузки данных</div>
                <button type="button" className={styles.retry} onClick={reload}>
                    Повторить
                </button>
            </div>
        );
    }

    if (months.length === 0) {
        return <div className={styles.empty}>За этот период заданий не было</div>;
    }

    return <ReportsCompletedTable months={months} onDateClick={handleDateClick} />;
}
