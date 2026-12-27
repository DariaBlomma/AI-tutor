import { useReportDetail } from '@/reports/hooks';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { ReportSummary } from '@/reports/ui/widgets/ReportSummary/ReportSummary.tsx';
import { ReportTaskPreview } from '@/reports/ui/widgets/ReportTaskPreview/ReportTaskPreview.tsx';
import { ReportPositionItem } from '@/reports/ui/widgets/ReportPositionItem/ReportPositionItem.tsx';
import { ReportAiComment } from '@/reports/ui/widgets/ReportAiComment/ReportAiComment.tsx';
import { attributeExtraAnswerToBlankPairs } from '@/reports/utils';
import { SpeakingResultSection } from '@/speaking/ui/widgets/SpeakingResultSection/SpeakingResultSection.tsx';
import { isManualReviewMechanic } from '@/task/utils';
import type { ReportDetailViewProps } from '@/reports/types';
import styles from './ReportDetailView.module.scss';

// Страница-отчёт по работе (общая учителю и ученику): устная работа — блок результата с проверкой
// учителя; остальные — сводка, задание, разбор по позициям и комментарий ИИ.
export function ReportDetailView({
    workId,
    fetcher,
    backLinkProps,
    showStudentName = true,
}: ReportDetailViewProps) {
    const { data: report, isLoading, isError, error } = useReportDetail(workId, fetcher);

    if (isLoading) {
        return (
            <div className={styles.loading}>
                <Loader />
                <p className={styles.loadingText}>Загрузка отчета...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div className={styles.error}>
                <BackLink {...(backLinkProps ?? { to: '/reports', label: 'К отчетам' })} />
                <h3>Не удалось загрузить отчет</h3>
                <p>Ошибка: {error?.message || 'Неизвестная ошибка'}</p>
            </div>
        );
    }

    if (!report) return null;

    // Устная работа: вместо разбора по позициям — ответ ученика (запись) и проверка учителя
    // (расшифровка, ошибки, комментарий в цветной разметке); у работ нет пунктов-прогрессов.
    const isSpeakingWork = isManualReviewMechanic(report.mechanic);

    return (
        <div className={styles.page}>
            <BackLink {...(backLinkProps ?? { to: '/reports', label: 'К отчетам' })} />

            <ReportSummary report={report} showStudentName={showStudentName} />

            {isSpeakingWork ? (
                <SpeakingResultSection
                    mechanic={report.mechanic}
                    taskInstruction={report.taskInstruction}
                    context={report.context}
                    questions={report.speakingQuestions}
                    criteria={report.examMechanicCriteria}
                    recording={report.recording}
                    recordingPurged={report.recordingPurged}
                    review={report.speakingReview}
                />
            ) : (
                <>
                    <ReportTaskPreview report={report} />

                    <section className={styles.section}>
                        <h2 className={styles.sectionTitle}>Разбор по позициям</h2>
                        <div className={styles.positionsList}>
                            {/* Атрибуция показа: пара без ответа получает токен, введённый
                                для «лишнего» утверждения (опечатка «6E» вместо «7E»). */}
                            {attributeExtraAnswerToBlankPairs(report.items).map((item) => (
                                <ReportPositionItem key={item.taskItemId} item={item} />
                            ))}
                        </div>
                    </section>

                    <section className={styles.section}>
                        <h2 className={styles.sectionTitle}>Комментарий ИИ</h2>
                        <ReportAiComment />
                    </section>
                </>
            )}
        </div>
    );
}
