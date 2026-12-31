import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useWorkExecution } from '@/student/hooks';
import { MAX_ATTEMPTS } from '@/student/data';
import { formatElapsed } from '@/student/utils';
import { ItemProgressStatus, ItemResult } from '@/student/types';
import { StudentRecordingPanel } from '@/student/ui/widgets/StudentRecordingPanel/StudentRecordingPanel.tsx';
import { BackLink } from '@/shared/widgets/BackLink/BackLink.tsx';
import { PositionStrip } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';
import type { PositionStripCell } from '@/shared/widgets/PositionStrip/PositionStrip.tsx';
import { TaskPreviewChips } from '@/task/ui/widgets/TaskPreviewChips/TaskPreviewChips.tsx';
import { TaskSourceLine } from '@/task/ui/widgets/TaskSourceLine/TaskSourceLine.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseRichTextViewer } from '@/shared/ui-kit/BaseRichTextViewer/BaseRichTextViewer.tsx';
import { isRichTextBlank } from '@/shared/utils';
import { isControlWork, isManualReviewMechanic, recordingFlow, validateMatchingAnswer } from '@/task/utils';
import { parseWordFormationContent, parseGapFillContent, parseMatchingData, parseTaskContext } from '@/task/utils';
import { TFNS_CHIP_OPTIONS } from '@/task/data';
import { TaskListeningMaterial } from '@/task/ui/widgets/TaskListeningMaterial/TaskListeningMaterial.tsx';
import { TaskDescriptionView } from '@/task/ui/widgets/TaskDescriptionView/TaskDescriptionView.tsx';
import { TaskImagesRow } from '@/task/ui/widgets/TaskImagesRow/TaskImagesRow.tsx';
import { TaskEssayVariants } from '@/task/ui/widgets/TaskEssayVariants/TaskEssayVariants.tsx';
import type { TaskMechanic } from '@/task/types';
import type { CefrLevel } from '@/shared/data';
import type { WorkExecutionViewProps } from '@/student/types';
import styles from './StudentWorkExecutionView.module.scss';

export function StudentWorkExecutionView({ workId }: WorkExecutionViewProps) {
    const navigate = useNavigate();
    const {
        workDetail,
        isLoading,
        isError,
        error,
        currentItemIndex,
        totalItems,
        solvedItems,
        elapsedSeconds,
        previousAnswers,
        itemResults,
        remainingAttempts,
        currentItem,
        answer,
        setAnswer,
        feedback,
        startWork,
        submitAnswer,
        submitMatchingAnswer,
        nextItem,
        completeWork,
        submitForReview,
        isSubmitting,
        isSubmittingForReview,
        submitForReviewError,
        isCompleting,
        isExpired,
        retryComplete,
    } = useWorkExecution(Number(workId));

    const isLastItem = currentItemIndex === totalItems - 1;
    const allItemsSolved = currentItemIndex === totalItems;

    // Matching — всё задание одним шагом: утверждения + один инпут ответов «1A 2B …».
    const isMatching = workDetail?.mechanic === 'MATCHING';
    // Gap fill: банк слов (если есть) показывается над пунктами — общий список слов упражнения.
    const isGapFill = workDetail?.mechanic === 'GAP_FILL';
    // TFNS: ответ выбирается чипами «1 — True / 2 — False / 3 — Not stated» вместо свободного ввода.
    const isTfns = workDetail?.mechanic === 'TFNS';
    const [formatError, setFormatError] = useState<string | null>(null);

    // Автостарт при монтировании
    useEffect(() => {
        startWork();
    }, [startWork]);

    // Навигация на отчёт после успешного завершения
    const navigateToReport = useRef(false);
    useEffect(() => {
        if (
            workDetail?.status === 'COMPLETED' &&
            !navigateToReport.current
        ) {
            navigateToReport.current = true;
            navigate({
                to: '/student/work/$workId/report',
                params: { workId: String(workId) },
                // Сохраняем ?from=<lessonId>, чтобы на отчёте показать «Вернуться к уроку».
                search: (prev) => ({ from: prev.from }),
            });
        }
    }, [workDetail?.status, navigate, workId]);

    const handleNext = () => {
        nextItem();
    };

    // Аудио материала задания в контрольной работе: без управления, звучит вместе с записью ответа.
    const taskAudioRef = useRef<HTMLAudioElement>(null);

    // === ЭКРАН: СРОК ИСТЁК ===
    if (isExpired) {
        return (
            <div className={styles.page}>
                <BackLink to="/" label="К заданиям" ariaLabel="Назад к заданиям" />
                <div className={styles.expiredBanner}>
                    <h2>Срок выполнения истёк</h2>
                    <p>Вы не успели завершить задание до дедлайна.</p>
                    <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary}`}
                        onClick={() =>
                            navigate({
                                to: '/student/work/$workId/report',
                                params: { workId: String(workId) },
                                // ?from=<lessonId> сохраняется и для просроченной работы.
                                search: (prev) => ({ from: prev.from }),
                            })
                        }
                    >
                        Посмотреть отчёт
                    </button>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className={styles.page}>
                <Loader />
            </div>
        );
    }

    if (isError || !workDetail) {
        return (
            <div className={styles.page}>
                <BackLink to="/" label="К заданиям" ariaLabel="Назад к заданиям" />
                <div className={styles.error}>
                    <p>Не удалось загрузить задание</p>
                    {error && <p className={styles.errorDetail}>{error}</p>}
                </div>
            </div>
        );
    }

    // === ЭКРАН: УСТНАЯ ЧАСТЬ ЕГЭ (Монолог / Диалог-расспрос / Интервью / Чтение вслух / Письмо / Эссе) ===
    // Ответ ученик записывает на сайте; письмо и эссе сдаются без записи. После сдачи —
    // статус «На проверке», результат появится в отчётах.
    const speakingContext = parseTaskContext(workDetail.context ?? null);
    const isPendingReview = workDetail.status === 'PENDING_REVIEW';
    const isExam = isControlWork(workDetail.executionVariant);
    // Как проходит запись по механике (лимит, подготовка в контрольной); null — работа сдаётся без записи.
    const flow = workDetail.mechanic ? recordingFlow(workDetail.mechanic, isExam) : null;
    // В контрольной работе материал задания (аудио интервьюера) слушают один раз — вместе с записью ответа.
    const isTaskAudioLocked = flow !== null;

    if (workDetail.mechanic && isManualReviewMechanic(workDetail.mechanic)) {
        return (
            <div className={styles.page}>
                <BackLink to="/" label="К заданиям" ariaLabel="Назад к заданиям" />

                <div className={styles.header}>
                    <h1>{workDetail.taskName}</h1>
                </div>

                <TaskPreviewChips
                    grammarTypes={workDetail.taskTypes ?? []}
                    topics={workDetail.topics ?? []}
                    mechanic={workDetail.mechanic as TaskMechanic | null}
                    examMechanicName={workDetail.examMechanicName}
                    isMixed={workDetail.isMixed ?? false}
                    levels={(workDetail.levels ?? []) as CefrLevel[]}
                />
                <TaskSourceLine source={workDetail.source} sourceUrl={workDetail.sourceUrl} />

                {workDetail.instruction && (
                    <div className={styles.speakingInstruction}>
                        <p>{workDetail.instruction}</p>
                    </div>
                )}

                {/* Устный «Монолог»: rich-описание задания + картинки рядом (у ЕГЭ ровно 2) */}
                {speakingContext?.type === 'SPEAKING' && speakingContext.description && (
                    <>
                        <TaskDescriptionView description={speakingContext.description} className={styles.listening} />
                        <TaskImagesRow imageUrls={speakingContext.imageUrls} className={styles.listening} />
                    </>
                )}

                {/* Эссе: два варианта задания (таблица и график) */}
                {speakingContext?.type === 'ESSAY' && (
                    <TaskEssayVariants
                        tableDescription={speakingContext.tableDescription}
                        chartDescription={speakingContext.chartDescription}
                        imageUrls={speakingContext.imageUrls}
                        className={styles.listening}
                    />
                )}

                {speakingContext?.type === 'AUDIO' && speakingContext.url && (
                    <div className={styles.listening}>
                        {isTaskAudioLocked && (
                            <p className={styles.lockedAudioHint}>
                                Аудио включится автоматически вместе с началом записи. Прослушать повторно нельзя.
                            </p>
                        )}
                        <TaskListeningMaterial
                            audioUrl={speakingContext.url}
                            title={speakingContext.title}
                            audioRef={isTaskAudioLocked ? taskAudioRef : undefined}
                            controls={!isTaskAudioLocked}
                        />
                    </div>
                )}

                {workDetail.mechanic === 'SPEAKING_QUESTIONS' && workDetail.items.length > 0 && (
                    <div className={styles.speakingQuestions}>
                        <h2 className={styles.speakingTitle}>Вопросы</h2>
                        <ol className={styles.speakingList}>
                            {workDetail.items.map((item) => (
                                <li key={item.id}>{item.prompt}</li>
                            ))}
                        </ol>
                    </div>
                )}

                {isPendingReview ? (
                    <div className={styles.pendingReview}>
                        <div className={styles.pendingReviewTitle}>Работа сдана на проверку</div>
                        <p>Учитель проверит работу и выставит баллы — результат появится в отчётах.</p>
                    </div>
                ) : flow !== null ? (
                    <div className={styles.listening}>
                        <StudentRecordingPanel
                            flow={flow}
                            taskAudioRef={isTaskAudioLocked ? taskAudioRef : undefined}
                            isSubmitting={isSubmittingForReview}
                            submitError={submitForReviewError}
                            onSubmit={(recording) => void submitForReview(recording)}
                        />
                    </div>
                ) : (
                    <div className={styles.actions}>
                        <button
                            type="button"
                            className={`${styles.btn} ${styles.btnPrimary}`}
                            onClick={() => void submitForReview()}
                            disabled={isSubmittingForReview}
                        >
                            {isSubmittingForReview ? 'Сдаём...' : 'Сдать на проверку'}
                        </button>
                        {submitForReviewError && <div className={styles.speakingError}>{submitForReviewError}</div>}
                    </div>
                )}
            </div>
        );
    }

    // === ЭКРАН: ЗАВЕРШЕНИЕ (ждём ответа бэка) ===
    if (allItemsSolved) {
        return (
            <div className={styles.page}>
                <BackLink to="/" label="К заданиям" ariaLabel="Назад к заданиям" />
                <Loader />
                <p style={{ textAlign: 'center', marginTop: '20px', color: '#666' }}>
                    {isCompleting
                        ? 'Завершение работы и подготовка отчёта...'
                        : 'Ошибка завершения. Попробовать снова?'}
                </p>
                {!isCompleting && (
                    <div style={{ textAlign: 'center', marginTop: '12px' }}>
                        <button
                            type="button"
                            className={`${styles.btn} ${styles.btnPrimary}`}
                            onClick={() => {
                                retryComplete();
                                completeWork();
                            }}
                        >
                            Попробовать снова
                        </button>
                    </div>
                )}
            </div>
        );
    }

    if (!currentItem) {
        return null;
    }

    // Контекст задания: аудирование — плеер; утверждения (matching) — нумерованным списком из пунктов.
    const context = parseTaskContext(workDetail.context ?? null);

    const attemptsExhausted =
        feedback && !feedback.correct && feedback.attemptsCount >= MAX_ATTEMPTS;

    const matchingStatementsText = isMatching
        ? workDetail.items
              .map((item, index) => `${index + 1}. ${parseMatchingData(item.data)?.text ?? ''}`)
              .join('\n')
        : '';

    // Формат ответа проверяется на фронте до отправки («1A 2B …»: номер + буква через пробел).
    const handleCheck = () => {
        if (isMatching) {
            const error = validateMatchingAnswer(answer, workDetail.items.length);
            if (error) {
                setFormatError(error);
                return;
            }
            setFormatError(null);
            void submitMatchingAnswer();
            return;
        }
        void submitAnswer();
    };

    return (
        <div className={styles.page}>
            <BackLink to="/" label="К заданиям" ariaLabel="Назад к заданиям" />

            <div className={styles.header}>
                <h1>{workDetail.taskName}</h1>
            </div>

            <TaskPreviewChips
                grammarTypes={workDetail.taskTypes ?? []}
                topics={workDetail.topics ?? []}
                mechanic={workDetail.mechanic as TaskMechanic | null}
                examMechanicName={workDetail.examMechanicName}
                isMixed={workDetail.isMixed ?? false}
                levels={(workDetail.levels ?? []) as CefrLevel[]}
            />
            <TaskSourceLine source={workDetail.source} sourceUrl={workDetail.sourceUrl} />

            {/* Банк слов gap fill (tasks.context.wordBank): общий список слов упражнения */}
            {isGapFill && context?.wordBank?.length ? (
                <div className={styles.wordBank}>
                    <span className={styles.wordBankLabel}>Слова:</span> {context.wordBank.join(', ')}
                </div>
            ) : null}

            {context?.type === 'AUDIO' && context.url && (
                <div className={styles.listening}>
                    <TaskListeningMaterial audioUrl={context.url} title={context.title} />
                </div>
            )}

            {/* Текст задания (TFNS — обычный и экзамен-формат): материал из tasks.context.text.
                Заголовок текста (context.title) не показываем — достаточно названия задания. */}
            {context?.type === 'TEXT' && context.text && !isRichTextBlank(context.text) && (
                <div className={styles.readingMaterial}>
                    <div className={styles.readingText}>
                        <BaseRichTextViewer value={context.text} />
                    </div>
                </div>
            )}

            {/* Progress (для matching всё задание — один шаг, по-пунктной навигации нет) */}
            {!isMatching && (
            <div className={styles.progress}>
                <div className={styles.progressTop}>
                    <span className={styles.progressLabel}>
                        {currentItemIndex + 1} из {totalItems}
                    </span>
                    <span className={styles.progressTime}>
                        {formatElapsed(elapsedSeconds)}
                    </span>
                </div>
                <div className={styles.progressBar}>
                    <div
                        className={styles.progressFill}
                        style={{
                            width: `${totalItems > 0 ? (solvedItems / totalItems) * 100 : 0}%`,
                        }}
                    />
                </div>

                <PositionStrip
                    cells={Array.from({ length: totalItems }, (_, i) => {
                        const progressItem = workDetail?.progress[i];
                        const isSolved = progressItem?.status === ItemProgressStatus.SOLVED;
                        const isFailed = progressItem?.status === ItemProgressStatus.FAILED;
                        const isCurrent = i === currentItemIndex;
                        const isCorrect = itemResults[i] === ItemResult.CORRECT;
                        const isIncorrect = itemResults[i] === ItemResult.INCORRECT;
                        const failedByAttempts =
                            isCurrent &&
                            feedback &&
                            !feedback.correct &&
                            feedback.attemptsCount >= MAX_ATTEMPTS;
                        const showFailed = isFailed || failedByAttempts;
                        return {
                            key: i,
                            label: String(i + 1),
                            state: isSolved
                                ? 'done'
                                : showFailed
                                  ? 'failed'
                                  : isCurrent
                                    ? 'current'
                                    : isCorrect
                                      ? 'correct'
                                      : isIncorrect
                                        ? 'incorrect'
                                        : undefined,
                            mark: isSolved ? '✓' : showFailed ? '✗' : undefined,
                        } satisfies PositionStripCell;
                    })}
                />
            </div>
            )}

            {/* Position Card */}
            <div className={styles.positionCard}>
                {!isMatching && currentItem.prompt && (
                    <p className={styles.prompt}>
                        {currentItem.prompt}
                        {workDetail.mechanic === 'WORD_FORMATION' && (
                            <>
                                {' '}
                                <span className={styles.baseWord}>
                                    {(() => {
                                        const content = parseWordFormationContent(
                                            currentItem.data,
                                        );
                                        return content?.base ? `(${content.base})` : '';
                                    })()}
                                </span>
                            </>
                        )}
                        {workDetail.mechanic === 'GAP_FILL' && (
                            <>
                                {' '}
                                <span className={styles.baseWord}>
                                    {(() => {
                                        const content = parseGapFillContent(currentItem.data);
                                        return content?.options?.length
                                            ? `(${content.options.join(', ')})`
                                            : '';
                                    })()}
                                </span>
                            </>
                        )}
                    </p>
                )}

                {isMatching && (
                    <p className={styles.prompt} style={{ whiteSpace: 'pre-line' }}>
                        {matchingStatementsText}
                    </p>
                )}

                {/* TFNS: чипы с каноническими ответами — те же, что в форме учителя (TFNS_CHIP_OPTIONS). */}
                {isTfns ? (
                    <div className={styles.chips}>
                        {TFNS_CHIP_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                className={`${styles.chip} ${answer === option.value ? styles.chipSelected : ''}`}
                                disabled={isSubmitting || Boolean(feedback?.correct) || Boolean(attemptsExhausted)}
                                onClick={() => setAnswer(option.value)}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                ) : (
                    <BaseInputText
                        id="answer-input"
                        placeholder={isMatching ? '1A 2B 3C 4D 5E 6F' : 'Введите ответ'}
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        disabled={
                            isSubmitting ||
                            Boolean(feedback?.correct) ||
                            Boolean(attemptsExhausted)
                        }
                        error={formatError ?? (feedback && !feedback.correct ? 'Неверный ответ' : undefined)}
                        variant="full"
                    />
                )}
            </div>

            {/* Feedback — неверный ответ (подсказка от ИИ, если есть) */}
            {feedback && !feedback.correct && feedback.hint && (
                <div className={styles.feedback}>
                    <span className={styles.feedbackMark}>✗</span>
                    <div>
                        <div className={styles.feedbackTitle}>Неверно</div>
                        <div className={styles.feedbackText}>{feedback.hint}</div>
                    </div>
                </div>
            )}

            {/* Feedback — верный ответ */}
            {feedback && feedback.correct && (
                <div className={`${styles.feedback} ${styles.feedbackCorrect}`}>
                    <span
                        className={`${styles.feedbackMark} ${styles.feedbackMarkCorrect}`}
                    >
                        ✓
                    </span>
                    <div>
                        <div
                            className={`${styles.feedbackTitle} ${styles.feedbackTitleCorrect}`}
                        >
                            Верно
                        </div>
                    </div>
                </div>
            )}

            {/* Attempts history */}
            {previousAnswers.length > 0 && (
                <div className={styles.attempts}>
                    <div className={styles.attemptsTitle}>Попытки</div>
                    {previousAnswers.map((prev) => (
                        <div key={prev.attempt} className={styles.attemptItem}>
                            <span className={styles.attemptNum}>
                                Попытка {prev.attempt}
                            </span>
                            <span className={styles.attemptValue}>{prev.value}</span>
                            <span
                                className={`${styles.attemptMark} ${prev.correct ? styles.attemptMarkCorrect : ''}`}
                            >
                                {prev.correct ? '✓' : '✗'}
                            </span>
                        </div>
                    ))}
                    {remainingAttempts > 0 && !feedback?.correct && (
                        <div className={styles.remainingAttempts}>
                            Осталось попыток: {remainingAttempts}
                        </div>
                    )}
                </div>
            )}

            {/* Action Buttons */}
            <div className={styles.actions}>
                {feedback && feedback.correct ? (
                    <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary}`}
                        onClick={handleNext}
                        disabled={isCompleting}
                    >
                        {isMatching || isLastItem ? 'Завершить' : 'Далее'}
                    </button>
                ) : attemptsExhausted ? (
                    <>
                        <div className={styles.attemptsLimitMessage}>
                            Попытки исчерпаны
                        </div>
                        <button
                            type="button"
                            className={`${styles.btn} ${styles.btnPrimary}`}
                            onClick={handleNext}
                            disabled={isCompleting}
                        >
                            {isMatching || isLastItem ? 'Завершить' : 'Далее'}
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary}`}
                        onClick={handleCheck}
                        disabled={!answer.trim() || isSubmitting}
                    >
                        {isSubmitting ? 'Проверка...' : 'Проверить'}
                    </button>
                )}
            </div>
        </div>
    );
}
