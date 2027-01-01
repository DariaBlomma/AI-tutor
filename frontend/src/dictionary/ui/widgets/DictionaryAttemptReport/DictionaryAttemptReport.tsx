import { useNavigate } from '@tanstack/react-router';

import { BaseButton } from '@/shared/ui-kit/BaseButton/BaseButton.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { getResultTone } from '@/shared/utils';
import { DICTIONARY_TRAINING_ROUTE } from '@/dictionary/data';
import { useVocabularyAttemptReport } from '@/dictionary/hooks';
import { DictionaryAttemptStats } from '@/dictionary/ui/base/DictionaryAttemptStats/DictionaryAttemptStats.tsx';
import { DictionaryAttemptWordCard } from '@/dictionary/ui/base/DictionaryAttemptWordCard/DictionaryAttemptWordCard.tsx';
import { DictionaryChips } from '@/dictionary/ui/base/DictionaryChips/DictionaryChips.tsx';
import { VocabularyAttemptStatus, VocabularyMode } from '@/dictionary/types';
import type { DictionaryAttemptReportProps } from '@/dictionary/types';
import {
    formatDictionaryAttemptDate,
    getDictionaryAttemptStats,
    isDictionaryAttemptFinished,
} from '@/dictionary/utils';

import styles from './DictionaryAttemptReport.module.scss';

// Детальный отчёт по попытке (дизайн dictionary_detail_view.md): заголовок — название словаря,
// дата второстепенно, чипы, итоги (точность в тоне результата, как в отчётах по заданиям)
// и разбор по словам. Сам загружает отчёт. «Произношение» после сдачи ждёт отметок учителя —
// показываем «На проверке»; незаконченную попытку можно продолжить.
export function DictionaryAttemptReport({ attemptId }: DictionaryAttemptReportProps) {
    const navigate = useNavigate();
    const { report, isLoading, error, reload } = useVocabularyAttemptReport(attemptId);

    if (isLoading) {
        return <Loader />;
    }

    if (error || !report) {
        return (
            <div className={styles.error}>
                <p>Не удалось загрузить отчёт</p>
                {error && <p className={styles.errorDetail}>{error}</p>}
                <BaseButton onClick={reload}>Повторить</BaseButton>
            </div>
        );
    }

    const isFinished = isDictionaryAttemptFinished(report.status);
    const isPendingReview = report.status === VocabularyAttemptStatus.PENDING_REVIEW;
    const isPronunciation = report.mode === VocabularyMode.PRONUNCIATION;
    const chips = [report.vocabularyTitle, report.courseName, ...(report.lessonTitle ? [report.lessonTitle] : [])];

    return (
        <>
            <header className={styles.header}>
                <h1>{report.vocabularyTitle}</h1>
                {isPendingReview && <span className={styles.badge}>На проверке у учителя</span>}
                <p className={styles.date}>{formatDictionaryAttemptDate(report.startedAt)}</p>
            </header>
            <DictionaryChips chips={chips} />

            {!isFinished && (
                <div className={styles.notice}>
                    <p>Проход не завершён.</p>
                    <BaseButton
                        className={styles.continueButton}
                        onClick={() => void navigate({
                            to: DICTIONARY_TRAINING_ROUTE,
                            params: { dictionaryId: String(report.vocabularyId) },
                        })}
                    >
                        Продолжить
                    </BaseButton>
                </div>
            )}

            {isFinished && (
                <>
                    <DictionaryAttemptStats
                        className={styles.stats}
                        stats={getDictionaryAttemptStats(report)}
                        accuracyTone={report.accuracyPercent == null ? null : getResultTone(report.accuracyPercent)}
                    />
                    <h2 className={styles.sectionTitle}>Разбор по словам</h2>
                    {report.words.map((word, index) => (
                        <DictionaryAttemptWordCard
                            key={word.sortOrder}
                            position={index + 1}
                            word={word}
                            isPronunciation={isPronunciation}
                        />
                    ))}
                </>
            )}
        </>
    );
}
