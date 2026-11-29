import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { Pagination } from '@/shared/ui-kit/Pagination/Pagination';
import { TaskAssignmentItem } from '@/task/ui/base/TaskAssignmentItem/TaskAssignmentItem.tsx';
import { StudentHomeworkProgressBar } from '@/student/ui/base/StudentHomeworkProgressBar/StudentHomeworkProgressBar';
import type { ReportsTasksListProps } from '@/reports/types/ui';
import styles from './ReportsTasksList.module.scss';

/** Презентационный список карточек назначений: загрузка / пусто / список + пагинация. */
export function ReportsTasksList({
    cards,
    isLoading,
    page,
    totalPages,
    totalElements,
    onPageChange,
}: ReportsTasksListProps) {
    if (isLoading) {
        return (
            <div className={styles.loading}>
                <Loader />
            </div>
        );
    }

    if (cards.length === 0) {
        return <div className={styles.empty}>Нет заданий</div>;
    }

    return (
        <>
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

            {totalPages >= 1 && (
                <Pagination
                    page={page}
                    totalPages={totalPages}
                    totalCount={totalElements}
                    onPageChange={onPageChange}
                />
            )}
        </>
    );
}
