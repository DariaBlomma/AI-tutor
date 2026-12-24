import { useReportDetail } from '@/reports/hooks/useReportDetail'; // Укажите ваш путь
import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx'; // Или ваш компонент ссылки
import { ReportSummary } from '@/reports/ui/widgets/ReportSummary/ReportSummary';
import { ReportTaskPreview } from '@/reports/ui/widgets/ReportTaskPreview/ReportTaskPreview';
import { ReportPositionItem } from '@/reports/ui/widgets/ReportPositionItem/ReportPositionItem';
import { ReportAiComment } from '@/reports/ui/widgets/ReportAiComment/ReportAiComment';
import { attributeExtraAnswerToBlankPairs } from '@/reports/utils';
import { SpeakingResultSection } from '@/speaking/ui/widgets/SpeakingResultSection/SpeakingResultSection.tsx';
import { isManualReviewMechanic } from '@/task/utils/examFormat';
import type { WorkReportDetailDto } from '@/reports/types';
import styles from './ReportDetailView.module.scss';

interface ReportDetailViewProps {
    workId: number;
    fetcher: () => Promise<WorkReportDetailDto>;
    backLinkProps?: { to: string; label: string };
    showStudentName?: boolean;
}

export function ReportDetailView({
    workId,
    fetcher,
    backLinkProps,
    showStudentName = true
}: ReportDetailViewProps) {
    // Передаем workId и fetcher в наш умный хук
    const { data: report, isLoading, isError, error } = useReportDetail(workId, fetcher);

    if (isLoading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '40px' }}>
                <Loader />
                <p style={{ marginLeft: '10px' }}>Загрузка отчета...</p>
            </div>
        );
    }

    if (isError) {
        return (
            <div style={{ padding: '20px', color: 'red' }}>
                {backLinkProps && <BackLink {...backLinkProps} />}
                <h3>Не удалось загрузить отчет</h3>
                <p>Ошибка: {error?.message || 'Неизвестная ошибка'}</p>
            </div>
        );
    }

    if (!report) return null;

    // Устная работа: вместо разбора по позициям — проверка учителя (расшифровка, ошибки,
    // комментарий в цветной разметке); у работ нет пунктов-прогрессов.
    const isSpeakingWork = isManualReviewMechanic(report.mechanic);

    return (
        <div className={styles.page}>
            <BackLink to="/reports" label="К отчетам" />

            <ReportSummary report={report} showStudentName={showStudentName} />

            {isSpeakingWork ? (
                <SpeakingResultSection
                    taskInstruction={report.taskInstruction}
                    context={report.context}
                    questions={report.speakingQuestions}
                    criteria={report.examMechanicCriteria}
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