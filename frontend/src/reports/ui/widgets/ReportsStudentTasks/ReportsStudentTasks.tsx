import { ReportsTasksLayout } from '@/reports/ui/layouts/ReportsTasksLayout/ReportsTasksLayout';
import { ReportsAssignmentFilters } from '@/reports/ui/widgets/ReportsAssignmentFilters/ReportsAssignmentFilters';
import { ReportsTasksList } from '@/reports/ui/base/ReportsTasksList/ReportsTasksList';
import { useReportsTaskView } from '@/reports/hooks/useReportsTaskView';
import styles from './ReportsStudentTasks.module.scss';

/** Страница списка назначений ученика (вкладка «ДЗ»). */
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
        handleStatusChange,
        handleDatePresetChange,
        handleDatePresetClear,
        handleDateRangeChange,
        handlePageChange,
    } = useReportsTaskView();

    if (isError) {
        return (
            <ReportsTasksLayout title="Домашние задания">
                <div className={styles.error}>Ошибка загрузки данных</div>
            </ReportsTasksLayout>
        );
    }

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
            />
            <ReportsTasksList
                cards={cards}
                isLoading={isLoading}
                page={page}
                totalPages={totalPages}
                totalElements={totalElements}
                onPageChange={handlePageChange}
            />
        </ReportsTasksLayout>
    );
}
