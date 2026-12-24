import { UITaskStatus } from '@/task/utils';
import { ReportsTasksLayout } from '@/reports/ui/layouts/ReportsTasksLayout/ReportsTasksLayout';
import { ReportsStudentSelect } from '@/reports/ui/widgets/ReportsStudentSelect/ReportsStudentSelect';
import { ReportsAssignmentFilters } from '@/reports/ui/widgets/ReportsAssignmentFilters/ReportsAssignmentFilters';
import { ReportsTasksList } from '@/reports/ui/base/ReportsTasksList/ReportsTasksList';
import { ReportsCompletedTasks } from '@/reports/ui/widgets/ReportsCompletedTasks/ReportsCompletedTasks';
import { useTeacherReportsTaskView } from '@/reports/hooks/useTeacherReportsTaskView';
import styles from './ReportsTeacherTasks.module.scss';

/** Страница отчётов учителя: выбор ученика + список его назначений / сводка по выполненным. */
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
