import { useNavigate } from '@tanstack/react-router';
import type { ReportsAssignmentItemProps } from '@/reports/types/ui';
import { ReportsStatusBadge } from '@/reports/ui/base/ReportsStatusBadge/ReportsStatusBadge';
import { ReportsAssignmentDate } from '@/reports/ui/base/ReportsAssignmentDate/ReportsAssignmentDate';
import { getReportsAssignmentBadgeType } from '@/reports/utils';
import { formatDeadline, formatCompletedAt, formatAssignedAt } from '@/reports/utils';
import { isControlWork, mechanicChipLabel } from '@/task/utils';
import { IconClipboard } from '@/shared/icons/IconClipboard.tsx';
import styles from './ReportsAssignmentItem.module.scss';

export function ReportsAssignmentItem({ card, showProgress, studentId = null }: ReportsAssignmentItemProps) {
    const navigate = useNavigate();
    const statusType = getReportsAssignmentBadgeType(card);
    const deadlineFormatted = formatDeadline(card.deadline);
    const completedAtFormatted = formatCompletedAt(card.completedAt ?? undefined);
    const assignedAtFormatted = formatAssignedAt(card.createdAt);

    // Учительский контекст: отчёт доступен только для завершённых работ (иначе бэк отдаёт 409),
    // поэтому незавершённые карточки не кликабельны — кроме «На проверке»: открытие формы проверки
    // устной работы (PENDING_REVIEW достижим только устными механиками).
    const isTeacherContext = studentId !== null;

    const handleClick = () => {
        if (isTeacherContext) {
            if (card.status === 'COMPLETED') {
                navigate({
                    to: '/teacher/students/$studentId/work/$workId/report',
                    params: { studentId: String(studentId), workId: String(card.id) },
                });
            } else if (card.status === 'PENDING_REVIEW') {
                navigate({
                    to: '/teacher/students/$studentId/work/$workId/review',
                    params: { studentId: String(studentId), workId: String(card.id) },
                });
            }
            return;
        }
        if (card.status === 'ASSIGNED' || card.status === 'IN_PROGRESS' || card.status === 'PENDING_REVIEW') {
            // Сданная на проверку работа открывается в том же экране — состояние «сдано на проверку».
            navigate({ to: '/student/work/$workId/execution', params: { workId: String(card.id) } });
        } else if (card.status === 'COMPLETED') {
            navigate({ to: '/student/work/$workId/report', params: { workId: String(card.id) } });
        }
    };

    const interactive = isTeacherContext
        ? card.status === 'COMPLETED' || card.status === 'PENDING_REVIEW'
        : card.status === 'ASSIGNED' || card.status === 'IN_PROGRESS' || card.status === 'PENDING_REVIEW' || card.status === 'COMPLETED';

    return (
        <div
            className={`${styles.hwItem} ${card.status === 'EXPIRED' ? styles.overdue : ''} ${interactive ? styles.clickable : ''} ${card.status === 'COMPLETED' ? styles.completed : ''}`}
            onClick={interactive ? handleClick : undefined}
        >
            <div className={styles.hwHeader}>
                <div className={styles.hwTitle}>{card.taskName ?? card.taskPublicId}</div>
                <ReportsStatusBadge type={statusType} />
            </div>
            <div className={styles.hwMeta}>
                <div className={styles.chips}>
                    {isControlWork(card.executionVariant) && (
                        <span className={`${styles.chip} ${styles.controlChip}`}>
                            <IconClipboard className={styles.controlChipIcon} />
                            Контрольная
                        </span>
                    )}
                    {card.mechanic && (
                        <span className={styles.chip}>{mechanicChipLabel(card.mechanic, card.examMechanicName)}</span>
                    )}
                    {card.isMixed && <span className={styles.chip}>Mixed</span>}
                    {card.levels && card.levels.length > 0 && (
                        <span className={styles.chip}>{card.levels.join(', ')}</span>
                    )}
                    {card.taskTypes && card.taskTypes.length > 0 && (
                        <span className={styles.chip}>{card.taskTypes[0].name}</span>
                    )}
                    {card.topics && card.topics.length > 0 && (
                        <span className={styles.chip}>{card.topics[0].name}</span>
                    )}
                </div>
                <ReportsAssignmentDate
                    deadline={deadlineFormatted}
                    statusType={statusType}
                    completedAt={completedAtFormatted}
                    assignedAt={assignedAtFormatted}
                    workStatus={card.status}
                />
            </div>
            {showProgress && <div className={styles.progress}>{showProgress}</div>}
        </div>
    );
}
