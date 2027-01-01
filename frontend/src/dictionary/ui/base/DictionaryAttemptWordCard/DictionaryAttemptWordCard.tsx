import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer.tsx';
import { PositionAnswerCard } from '@/shared/widgets/PositionAnswerCard/PositionAnswerCard.tsx';
import type { PositionAnswerStatus } from '@/shared/widgets/PositionAnswerCard/PositionAnswerCard.tsx';
import { PositionAnswerRow } from '@/shared/widgets/PositionAnswerCard/PositionAnswerRow.tsx';
import type { PositionAnswerRowTone } from '@/shared/widgets/PositionAnswerCard/PositionAnswerRow.tsx';
import type { DictionaryAttemptWordCardProps } from '@/dictionary/types';

import styles from './DictionaryAttemptWordCard.module.scss';

// Карточка слова в отчёте на общей разметке разбора отчёта: «Слово N» с вердиктом (верно/ошибка/
// на проверке), вопрос и ответ ученика (текст или запись); у ошибки — правильное слово.
export function DictionaryAttemptWordCard({ position, word, isPronunciation }: DictionaryAttemptWordCardProps) {
    const isAnswered = word.studentAnswer != null || word.audioUrl != null;
    const status: PositionAnswerStatus =
        word.isCorrect === true ? 'correct' : word.isCorrect === false ? 'wrong' : 'neutral';
    const tone: PositionAnswerRowTone =
        word.isCorrect === true ? 'correct' : word.isCorrect === false ? 'wrong' : 'none';

    return (
        <PositionAnswerCard
            header={`Слово ${position}`}
            status={status}
            badge={status === 'neutral' ? (isAnswered ? 'На проверке' : 'Нет ответа') : undefined}
            prompt={
                isPronunciation ? (
                    <>
                        {word.word}
                        {word.transcription && <span className={styles.transcription}> {word.transcription}</span>}
                    </>
                ) : (
                    (word.translation ?? word.word)
                )
            }
        >
            <PositionAnswerRow
                label="Ответ ученика:"
                value={
                    isPronunciation
                        ? (word.audioUrl ? <AudioPlayer src={word.audioUrl} /> : 'Нет записи')
                        : (word.studentAnswer ?? '—')
                }
                tone={tone}
            />
            {word.isCorrect === false && (
                <PositionAnswerRow label="Правильный:" value={word.word} tone="correct" />
            )}
        </PositionAnswerCard>
    );
}
