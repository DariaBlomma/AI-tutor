import { useNavigate } from '@tanstack/react-router';
import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { TaskListeningMaterial } from '@/task/ui/widgets/TaskListeningMaterial/TaskListeningMaterial.tsx';
import { TaskTranscript } from '@/task/ui/widgets/TaskTranscript/TaskTranscript.tsx';
import { TaskDescriptionView } from '@/task/ui/widgets/TaskDescriptionView/TaskDescriptionView.tsx';
import { TaskCriteriaBlock } from '@/task/ui/widgets/TaskCriteriaBlock/TaskCriteriaBlock.tsx';
import { TaskImagesRow } from '@/task/ui/widgets/TaskImagesRow/TaskImagesRow.tsx';
import { TaskEssayVariants } from '@/task/ui/widgets/TaskEssayVariants/TaskEssayVariants.tsx';
import { parseTaskContext } from '@/task/utils';
import { SpeakingReviewForm } from '@/speaking/ui/widgets/SpeakingReviewForm/SpeakingReviewForm.tsx';
import { SpeakingAnswerBlock } from '@/speaking/ui/widgets/SpeakingAnswerBlock/SpeakingAnswerBlock.tsx';
import { useSpeakingReview } from '@/speaking/hooks';
import type { SpeakingReviewSaveRequest, SpeakingReviewViewProps } from '@/speaking/types';
import styles from './SpeakingReviewView.module.scss';

// Страница проверки учителем устной работы: задание (название/инструкция), исходные данные
// (вопросы «Диалог-расспроса» или аудио «Интервью» + расшифровка), ответ ученика (запись и
// статус авторасшифровки) и форма проверки. Открывается для работ со статусом «На проверке»
// и для уже проверенных (правка). После успешного сохранения — редирект на «Отчёты».
export function SpeakingReviewView({ workId, studentId }: SpeakingReviewViewProps) {
    const navigate = useNavigate();
    const {
        form,
        isLoading,
        isError,
        error,
        saveReview,
        isSaving,
        saveError,
        retryTranscription,
        isRetryingTranscription,
        retryTranscriptionError,
    } = useSpeakingReview(workId);

    // ?student= возвращает учителя на «Отчёты» с тем же выбранным учеником (фильтр в URL).
    const reportsSearch = studentId != null ? { student: studentId } : undefined;

    // Сохранение прошло -> работа проверена: сразу к «Отчётам». Ошибка бэка остаётся на форме.
    const handleSave = async (payload: SpeakingReviewSaveRequest) => {
        await saveReview(payload);
        void navigate({ to: '/teacher/students/reports', search: { student: studentId ?? undefined } });
    };

    if (isLoading) {
        return (
            <div className={styles.page}>
                <BackLink to="/teacher/students/reports" label="К отчётам" search={reportsSearch} />
                <Loader />
            </div>
        );
    }

    if (isError || !form) {
        return (
            <div className={styles.page}>
                <BackLink to="/teacher/students/reports" label="К отчётам" search={reportsSearch} />
                <div className={styles.notice}>{error ?? 'Работа не найдена.'}</div>
            </div>
        );
    }

    const context = parseTaskContext(form.context);

    return (
        <div className={styles.page}>
            <BackLink to="/teacher/students/reports" label="К отчётам" search={reportsSearch} />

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

            {/* Расшифровка записи (вопросы интервьюера) — с цветами и форматированием */}
            {context?.type === 'AUDIO' && context.transcript && (
                <section className={styles.section}>
                    <TaskTranscript transcript={context.transcript} />
                </section>
            )}

            {/* Устный «Монолог»: rich-описание задания + картинки рядом (у ЕГЭ ровно 2) */}
            {context?.type === 'SPEAKING' && context.description && (
                <section className={styles.section}>
                    <TaskDescriptionView description={context.description} />
                    <TaskImagesRow imageUrls={context.imageUrls} className={styles.imagesRow} />
                </section>
            )}

            {/* Эссе: два варианта задания (таблица и график) */}
            {context?.type === 'ESSAY' && (
                <section className={styles.section}>
                    <TaskEssayVariants
                        tableDescription={context.tableDescription}
                        chartDescription={context.chartDescription}
                        imageUrls={context.imageUrls}
                    />
                </section>
            )}

            {/* Ответ ученика: запись и статус авторасшифровки (для механик без записи не показывается) */}
            <SpeakingAnswerBlock
                className={styles.section}
                mechanic={form.mechanic}
                recording={form.recording}
                recordingPurged={form.recordingPurged}
                transcription={form.transcription}
                onRetryTranscription={() => void retryTranscription()}
                isRetryingTranscription={isRetryingTranscription}
                retryTranscriptionError={retryTranscriptionError}
            />

            {/* Критерии оценки механики (HTML из каталога) — до формы проверки */}
            <TaskCriteriaBlock criteria={form.criteria} className={styles.section} />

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

            <SpeakingReviewForm form={form} onSave={handleSave} isSaving={isSaving} saveError={saveError} />
        </div>
    );
}
