import { useNavigate } from '@tanstack/react-router';
import { AuthService } from '@/auth/services/AuthService';
import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { useCompletedReports, useExamCompletedReports } from '@/reports/hooks';
import { ReportsCompletedTable } from '@/reports/ui/base/ReportsCompletedTable/ReportsCompletedTable';
import { ReportsExamTable } from '@/reports/ui/base/ReportsExamTable/ReportsExamTable';
import type { ReportsCompletedTasksProps } from '@/reports/types/ui';
import styles from './ReportsCompletedTasks.module.scss';

/**
 * Секция вкладки «Завершено»: сводка по выполненным заданиям.
 * «Обычные» — таблица по месяцам с drill-down, «Экзамен» — таблица заданий ЕГЭ с баллами.
 */
export function ReportsCompletedTasks({
    studentId = null,
    completedAtFrom = null,
    completedAtTo = null,
    exam,
    variantFilter,
}: ReportsCompletedTasksProps) {
    const navigate = useNavigate();
    const isTeacher = AuthService.hasTeacherAccess();
    const regular = useCompletedReports({
        studentId,
        completedAtFrom,
        completedAtTo,
        executionVariant: variantFilter,
        enabled: !exam,
    });
    const examReport = useExamCompletedReports({
        studentId,
        completedAtFrom,
        completedAtTo,
        executionVariant: variantFilter,
        enabled: exam,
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
                // Валидатор роута требует ключ from (в ДЗ возврата к уроку нет).
                search: { from: undefined },
            });
        }
    };

    const { isLoading, isError, reload } = exam ? examReport : regular;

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

    if (exam) {
        if (examReport.months.length === 0) {
            return (
                <div className={styles.empty}>
                    {examReport.anyCompletedExamWorks
                        ? 'За этот период заданий не было'
                        : 'Вы ещё не решали экзаменационные задания. Здесь будет отображаться ваш прогресс по заданиям формата ЕГЭ'}
                </div>
            );
        }
        return <ReportsExamTable months={examReport.months} onDateClick={handleDateClick} />;
    }

    if (regular.months.length === 0) {
        return <div className={styles.empty}>За этот период заданий не было</div>;
    }

    return <ReportsCompletedTable months={regular.months} onDateClick={handleDateClick} />;
}
