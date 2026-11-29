import { ReportsTasksLayout } from '@/reports/ui/layouts/ReportsTasksLayout/ReportsTasksLayout';
import { ReportsStudentSelect } from '@/reports/ui/widgets/ReportsStudentSelect/ReportsStudentSelect';
import { ReportsAssignmentFilters } from '@/reports/ui/widgets/ReportsAssignmentFilters/ReportsAssignmentFilters';
import { ReportsTasksList } from '@/reports/ui/base/ReportsTasksList/ReportsTasksList';
import { useTeacherReportsTaskView } from '@/reports/hooks/useTeacherReportsTaskView';
import styles from './ReportsTeacherTasks.module.scss';

/** Страница отчётов учителя: выбор ученика + список его назначений. */
export function ReportsTeacherTasks() {
    const {
        students,
        studentsLoading,
        studentsError,
        selectedStudentId,
        handleStudentChange,
        statusFilter,
        datePreset,
        dateRange,
        page,
        cards,
        totalElements,
        totalPages,
        isLoading,
        isError,
        handleStatusChange,
        handleDatePresetChange,
        handleDatePresetClear,
        handleDateRangeChange,
        handlePageChange,
    } = useTeacherReportsTaskView();

    return (
        <ReportsTasksLayout title="Отчёты">
            <ReportsStudentSelect
                students={students}
                value={selectedStudentId}
                onChange={handleStudentChange}
                isLoading={studentsLoading}
            />

            {studentsError && <div className={styles.error}>Не удалось загрузить список учеников</div>}

            {!studentsError && selectedStudentId === null && (
                <div className={styles.notice}>Выберите ученика для просмотра отчётов</div>
            )}

            {!studentsError && selectedStudentId !== null && (
                <>
                    {isError ? (
                        <div className={styles.error}>Ошибка загрузки данных</div>
                    ) : (
                        <>
                            <ReportsAssignmentFilters
                                statusFilter={statusFilter}
                                onStatusChange={handleStatusChange}
                                datePreset={datePreset}
                                onDatePresetChange={handleDatePresetChange}
                                onDatePresetClear={handleDatePresetClear}
                                dateRange={dateRange}
                                onDateRangeChange={handleDateRangeChange}
                            />
                            <ReportsTasksList
                                cards={cards}
                                isLoading={isLoading}
                                page={page}
                                totalPages={totalPages}
                                totalElements={totalElements}
                                onPageChange={handlePageChange}
                            />
                        </>
                    )}
                </>
            )}
        </ReportsTasksLayout>
    );
}
