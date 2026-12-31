import { getInitials } from '@/shared/utils/getInitials';
import { TaskPreviewChips } from '@/task/ui/widgets/TaskPreviewChips/TaskPreviewChips';
import { TaskSourceLine } from '@/task/ui/widgets/TaskSourceLine/TaskSourceLine';
import { isManualReviewMechanic } from '@/task/utils/examFormat';
import type { TaskMechanic } from '@/task/types';
import type { WorkReportDetailDto } from '@/reports/types';
import styles from './ReportSummary.module.scss';

interface FormatDurationResult {
    minutes: number;
    seconds: number;
}

function formatDuration(seconds: number | null): string {
    if (seconds == null) return '—';
    const { minutes, seconds: sec } = _formatDurationInternal(seconds);
    return `${minutes} мин ${sec} с`;
}

function _formatDurationInternal(seconds: number): FormatDurationResult {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return { minutes, seconds: secs };
}

interface ReportSummaryProps {
    report: WorkReportDetailDto;
    showStudentName?: boolean;
}

export function ReportSummary({ report, showStudentName = false }: ReportSummaryProps) {
    // Механика задания — на уровне Task, не нужно извлекать из пунктов.
    const mechanic: TaskMechanic | null = report.mechanic ?? null;
    // Устная работа: у неё нет пунктов-прогрессов — вместо времени/ошибок/позиций только баллы.
    const isSpeakingWork = mechanic != null && isManualReviewMechanic(mechanic);
    // «Позиций» — верные единицы из учитываемых: для matching это пары (утверждения
    // с эталоном, «лишние» не считаются), для остальных форматов — все пункты.
    const countedItems = report.items.filter(
        (item) => mechanic !== 'MATCHING' || Boolean(item.correctAnswer),
    );
    const totalItems = countedItems.length;
    const solvedItems = countedItems.filter((item) => item.correct).length;

    return (
        <div className={styles.summary}>
            <div className={styles.header}>
                <div className={styles.titleBlock}>
                    <h1 className={styles.title}>{report.taskName?.trim() || report.taskPublicId}</h1>
                    {showStudentName && (
                        <div className={styles.studentInfo}>
                            <div className={styles.avatar}>
                                {getInitials(report.studentName)}
                            </div>
                            <span className={styles.studentName}>{report.studentName}</span>
                        </div>
                    )}
                </div>
            </div>

            <TaskPreviewChips
                levels={[]}
                // id синтетический — нужен TaskPreviewChips только для React-ключей,
                // поэтому берём индекс, чтобы ключи не дублировались.
                grammarTypes={report.taskTypes.map((t, i) => ({ id: i, name: t, description: null, isActive: true }))}
                topics={report.topics.map((t, i) => ({ id: i, name: t }))}
                mechanic={mechanic}
                examMechanicName={report.examMechanicName}
                isMixed={report.isMixed ?? false}
            />
            <TaskSourceLine source={report.source} sourceUrl={report.sourceUrl} />

            <div className={styles.metrics}>
                {isSpeakingWork ? (
                    report.score != null && report.maxScore != null && (
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Баллы</span>
                            <span className={styles.metricValue}>
                                {report.score} / {report.maxScore}
                            </span>
                        </div>
                    )
                ) : (
                    <>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Время</span>
                            <span className={styles.metricValue}>{formatDuration(report.durationSeconds)}</span>
                        </div>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Ошибок</span>
                            <span className={styles.metricValue}>{report.errorsCount}</span>
                        </div>
                        <div className={styles.metric}>
                            <span className={styles.metricLabel}>Позиций</span>
                            <span className={styles.metricValue}>
                                {solvedItems} / {totalItems}
                            </span>
                        </div>
                        {report.score != null && report.maxScore != null && (
                            <div className={styles.metric}>
                                <span className={styles.metricLabel}>Баллы</span>
                                <span className={styles.metricValue}>
                                    {report.score} / {report.maxScore}
                                </span>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
