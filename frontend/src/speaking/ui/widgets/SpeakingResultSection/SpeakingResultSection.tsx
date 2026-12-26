import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
import { parseTaskContext } from '@/task/utils';
import { TaskListeningMaterial } from '@/task/ui/widgets/TaskListeningMaterial/TaskListeningMaterial.tsx';
import { TaskDescriptionView } from '@/task/ui/widgets/TaskDescriptionView/TaskDescriptionView.tsx';
import { TaskCriteriaBlock } from '@/task/ui/widgets/TaskCriteriaBlock/TaskCriteriaBlock.tsx';
import { TaskImagesRow } from '@/task/ui/widgets/TaskImagesRow/TaskImagesRow.tsx';
import { TaskEssayVariants } from '@/task/ui/widgets/TaskEssayVariants/TaskEssayVariants.tsx';
import { SpeakingMarkupLegend } from '@/speaking/ui/base/SpeakingMarkupLegend/SpeakingMarkupLegend.tsx';
import { SpeakingAnswerBlock } from '@/speaking/ui/widgets/SpeakingAnswerBlock/SpeakingAnswerBlock.tsx';
import type { SpeakingResultSectionProps } from '@/speaking/types';
import styles from './SpeakingResultSection.module.scss';

// Результат устной работы в отчёте (общий экран учителю и ученику): инструкция, свои данные
// (вопросы или аудио), ответ ученика (запись), критерии оценки и проверка учителя — расшифровка,
// ошибки, комментарий в цветной разметке. Цветной HTML показывается через BaseRichTextViewer
// (без innerHTML).
export function SpeakingResultSection({
    mechanic,
    taskInstruction,
    context,
    questions,
    criteria,
    recording,
    recordingPurged,
    review,
}: SpeakingResultSectionProps) {
    const parsedContext = parseTaskContext(context);

    return (
        <div className={styles.section}>
            {taskInstruction && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Описание</h2>
                    <p className={styles.instruction}>{taskInstruction}</p>
                </section>
            )}

            {parsedContext?.type === 'AUDIO' && parsedContext.url && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Аудио</h2>
                    <TaskListeningMaterial audioUrl={parsedContext.url} title={parsedContext.title} />
                </section>
            )}

            {/* Расшифровка записи (вопросы интервьюера) — с цветами и форматированием */}
            {parsedContext?.type === 'AUDIO' && parsedContext.transcript && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Расшифровка записи</h2>
                    <BaseRichTextViewer value={parsedContext.transcript} />
                </section>
            )}

            {/* Устный «Монолог»: rich-описание задания + картинки рядом (у ЕГЭ ровно 2) */}
            {parsedContext?.type === 'SPEAKING' && parsedContext.description && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Задание</h2>
                    <TaskDescriptionView description={parsedContext.description} />
                    <TaskImagesRow imageUrls={parsedContext.imageUrls} className={styles.imagesRow} />
                </section>
            )}

            {/* Эссе: два варианта задания (таблица и график) */}
            {parsedContext?.type === 'ESSAY' && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Задание</h2>
                    <TaskEssayVariants
                        tableDescription={parsedContext.tableDescription}
                        chartDescription={parsedContext.chartDescription}
                        imageUrls={parsedContext.imageUrls}
                    />
                </section>
            )}

            {/* Ответ ученика: запись устного ответа (для механик без записи не показывается) */}
            <SpeakingAnswerBlock
                className={styles.block}
                mechanic={mechanic}
                recording={recording}
                recordingPurged={recordingPurged}
            />

            {/* Критерии оценки механики — ученику только в отчёте (решение пользователя) */}
            <TaskCriteriaBlock criteria={criteria} />

            {questions && questions.length > 0 && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Вопросы</h2>
                    <ol className={styles.questions}>
                        {questions.map((question, index) => (
                            <li key={index}>{question}</li>
                        ))}
                    </ol>
                </section>
            )}

            {review && (
                <section className={styles.block}>
                    <h2 className={styles.blockTitle}>Проверка учителя</h2>
                    <SpeakingMarkupLegend />
                    {/* Расшифровка без подзаголовка — блок и так под «Проверкой учителя» */}
                    <div className={styles.reviewBlock}>
                        <BaseRichTextViewer value={review.transcriptHtml} />
                    </div>
                    {review.errorsHtml && (
                        <div className={styles.reviewBlock}>
                            <h3 className={styles.reviewLabel}>Ошибки</h3>
                            <BaseRichTextViewer value={review.errorsHtml} />
                        </div>
                    )}
                    {review.commentHtml && (
                        <div className={styles.reviewBlock}>
                            <h3 className={styles.reviewLabel}>Комментарий</h3>
                            <BaseRichTextViewer value={review.commentHtml} />
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}
