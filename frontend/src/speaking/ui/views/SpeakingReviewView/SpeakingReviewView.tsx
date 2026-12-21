import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader';
import { TaskListeningMaterial } from '@/task/ui/widgets/TaskListeningMaterial/TaskListeningMaterial.tsx';
import { parseTaskContext } from '@/task/utils/parseTaskContent.ts';
import { SpeakingReviewForm } from '@/speaking/ui/widgets/SpeakingReviewForm/SpeakingReviewForm.tsx';
import { useSpeakingReview } from '@/speaking/hooks';
import type { SpeakingReviewViewProps } from '@/speaking/types';
import styles from './SpeakingReviewView.module.scss';

// Страница проверки учителем устной работы: задание (название/инструкция), исходные данные
// (вопросы «Диалог-расспроса» или аудио «Интервью») и форма проверки. Открывается для работ
// со статусом «На проверке» и для уже проверенных (правка).
export function SpeakingReviewView({ workId }: SpeakingReviewViewProps) {
    const { form, isLoading, isError, error, saveReview, isSaving, saveError, isSaved } = useSpeakingReview(workId);

    if (isLoading) {
        return (
            <div className={styles.page}>
                <BackLink to="/reports" label="К отчётам" />
                <Loader />
            </div>
        );
    }

    if (isError || !form) {
        return (
            <div className={styles.page}>
                <BackLink to="/reports" label="К отчётам" />
                <div className={styles.notice}>{error ?? 'Работа не найдена.'}</div>
            </div>
        );
    }

    const context = parseTaskContext(form.context);

    return (
        <div className={styles.page}>
            <BackLink to="/reports" label="К отчётам" />

            <div className={styles.header}>
                <h1>{form.taskName?.trim() || form.taskPublicId}</h1>
                <p className={styles.studentName}>{form.studentName}</p>
                {form.taskInstruction && <p className={styles.instruction}>{form.taskInstruction}</p>}
            </div>

            {context?.type === 'AUDIO' && context.url && (
                <div className={styles.listening}>
                    <TaskListeningMaterial audioUrl={context.url} title={context.title} />
                </div>
            )}

            {form.questions.length > 0 && (
                <section className={styles.section}>
                    <h2 className={styles.sectionTitle}>Вопросы</h2>
                    <ol className={styles.questions}>
                        {form.questions.map((question, index) => (
                            <li key={index}>{question}</li>
                        ))}
                    </ol>
                </section>
            )}

            {isSaved && <div className={styles.savedNotice}>Проверка сохранена — работа переведена в «Выполнено».</div>}

            <SpeakingReviewForm form={form} onSave={saveReview} isSaving={isSaving} saveError={saveError} />
        </div>
    );
}
