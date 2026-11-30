import { UITaskStatus } from '@/task/types/ui';
import { ReportsTasksLayout } from '@/reports/ui/layouts/ReportsTasksLayout/ReportsTasksLayout';
import { ReportsAssignmentFilters } from '@/reports/ui/widgets/ReportsAssignmentFilters/ReportsAssignmentFilters';
import { ReportsTasksList } from '@/reports/ui/base/ReportsTasksList/ReportsTasksList';
import { ReportsCompletedTasks } from '@/reports/ui/widgets/ReportsCompletedTasks/ReportsCompletedTasks';
import { useReportsTaskView } from '@/reports/hooks/useReportsTaskView';
import styles from './ReportsStudentTasks.module.scss';

/** Страница списка назначений ученика (вкладка «ДЗ»/«Отчёты»). */
export function ReportsStudentTasks() {
    const {
        statusFilter,
        datePreset,
        dateRange,
        page,
        cards,
        totalElements,
        totalPages,
        isLoading,
        isError,
        exam,
        completedAtFrom,
        completedAtTo,
        handleStatusChange,
        handleDatePresetChange,
        handleDatePresetClear,
        handleDateRangeChange,
        handlePageChange,
        handleExamChange,
    } = useReportsTaskView();

    const isCompleted = statusFilter === UITaskStatus.COMPLETED;

    return (
        <ReportsTasksLayout title="Домашние задания">
            <ReportsAssignmentFilters
                statusFilter={statusFilter}
                onStatusChange={handleStatusChange}
                datePreset={datePreset}
                onDatePresetChange={handleDatePresetChange}
                onDatePresetClear={handleDatePresetClear}
                dateRange={dateRange}
                onDateRangeChange={handleDateRangeChange}
                examMode={exam}
                onExamModeChange={handleExamChange}
            />

            {isCompleted ? (
                <ReportsCompletedTasks
                    exam={exam}
                    completedAtFrom={completedAtFrom}
                    completedAtTo={completedAtTo}
                />
            ) : isError ? (
                <div className={styles.error}>Ошибка загрузки данных</div>
            ) : (
                <ReportsTasksList
                    cards={cards}
                    isLoading={isLoading}
                    page={page}
                    totalPages={totalPages}
                    totalElements={totalElements}
                    onPageChange={handlePageChange}
                />
            )}
        </ReportsTasksLayout>
    );
}
