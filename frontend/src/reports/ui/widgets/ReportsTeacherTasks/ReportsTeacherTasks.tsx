import { UITaskStatus } from '@/task/utils';
import { ReportsTasksLayout } from '@/reports/ui/layouts/ReportsTasksLayout/ReportsTasksLayout';
import { ReportsAssignmentFilters } from '@/reports/ui/widgets/ReportsAssignmentFilters/ReportsAssignmentFilters';
import { ReportsTasksList } from '@/reports/ui/base/ReportsTasksList/ReportsTasksList';
import { ReportsCompletedTasks } from '@/reports/ui/widgets/ReportsCompletedTasks/ReportsCompletedTasks';
import { useTeacherReportsTaskView } from '@/reports/hooks/useTeacherReportsTaskView';
import styles from './ReportsTeacherTasks.module.scss';

/** Таб «Отчеты» раздела «Ученики»: назначения и сводка выбранного ученика.
 *  Выбор ученика — общий селект навигации раздела (TeacherStudentsNav), не здесь. */
export function ReportsTeacherTasks() {
    const {
        selectedStudentId,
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
        variantFilter,
        handleStatusChange,
        handleDatePresetChange,
        handleDatePresetClear,
        handleDateRangeChange,
        handlePageChange,
        handleExamChange,
        handleVariantFilterChange,
    } = useTeacherReportsTaskView();

    const isCompleted = statusFilter === UITaskStatus.COMPLETED;

    return (
        // Без заголовка: имя вкладки «Отчеты» уже видно в табах раздела «Ученики».
        <ReportsTasksLayout>
            {selectedStudentId === null && (
                <div className={styles.notice}>Выберите ученика для просмотра отчётов</div>
            )}

            {selectedStudentId !== null && (
                <>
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
                        variantFilter={variantFilter}
                        onVariantFilterChange={handleVariantFilterChange}
                    />

                    {isCompleted ? (
                        <ReportsCompletedTasks
                            studentId={selectedStudentId}
                            exam={exam}
                            completedAtFrom={completedAtFrom}
                            completedAtTo={completedAtTo}
                            variantFilter={variantFilter}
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
                            studentId={selectedStudentId}
                        />
                    )}
                </>
            )}
        </ReportsTasksLayout>
    );
}
