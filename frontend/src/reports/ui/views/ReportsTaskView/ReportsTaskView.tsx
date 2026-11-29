import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { Pagination } from '@/shared/ui-kit/Pagination/Pagination';
import { StudentHomeworkFilters } from '@/student/ui/widgets/StudentHomeworkFilters/StudentHomeworkFilters';
import { TaskAssignmentItem } from '@/task/ui/base/TaskAssignmentItem/TaskAssignmentItem.tsx';
import { StudentHomeworkProgressBar } from '@/student/ui/base/StudentHomeworkProgressBar/StudentHomeworkProgressBar';
import { useReportsTaskView } from '@/reports/hooks';
import styles from './ReportsTaskView.module.scss';

export function ReportsTaskView() {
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
            <div className={styles.container}>
                <div className={styles.error}>Ошибка загрузки данных</div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1>Домашние задания</h1>
            </div>

            <StudentHomeworkFilters
                statusFilter={statusFilter}
                onStatusChange={handleStatusChange}
                datePreset={datePreset}
                onDatePresetChange={handleDatePresetChange}
                onDatePresetClear={handleDatePresetClear}
                dateRange={dateRange}
                onDateRangeChange={handleDateRangeChange}
            />

            {isLoading ? (
                <div className={styles.loading}>
                    <Loader />
                </div>
            ) : cards.length === 0 ? (
                <div className={styles.empty}>Нет заданий</div>
            ) : (
                <div className={styles.list}>
                    {cards.map((card) => (
                        <TaskAssignmentItem
                            key={card.id}
                            card={card}
                            showProgress={
                                card.totalItems > 0 ? (
                                    <StudentHomeworkProgressBar
                                        completed={card.completedItems}
                                        total={card.totalItems}
                                    />
                                ) : undefined
                            }
                        />
                    ))}
                </div>
            )}

            {!isLoading && totalPages >= 1 && (
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    totalCount={totalElements}
                    onPageChange={handlePageChange}
                />
            )}
        </div>
    );
}
