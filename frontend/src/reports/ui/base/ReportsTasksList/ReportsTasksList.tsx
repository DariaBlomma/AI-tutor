import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { Pagination } from '@/shared/ui-kit/Pagination/Pagination';
import { ReportsAssignmentItem } from '@/reports/ui/base/ReportsAssignmentItem/ReportsAssignmentItem';
import { ReportsProgressBar } from '@/reports/ui/base/ReportsProgressBar/ReportsProgressBar';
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
    studentId = null,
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
                    <ReportsAssignmentItem
                        key={card.id}
                        card={card}
                        studentId={studentId}
                        showProgress={
                            card.totalItems > 0 ? (
                                <ReportsProgressBar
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
