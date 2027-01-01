import type { WorkItemAnswerDto } from '@/reports/types';
import { parseMatchingData } from '@/task/utils/parseTaskContent';
import { TaskItemExplanation } from '@/task/ui/base/TaskItemExplanation/TaskItemExplanation.tsx';
import { PositionAnswerCard } from '@/shared/widgets/PositionAnswerCard/PositionAnswerCard.tsx';
import type { PositionAnswerStatus } from '@/shared/widgets/PositionAnswerCard/PositionAnswerCard.tsx';
import { PositionAnswerRow } from '@/shared/widgets/PositionAnswerCard/PositionAnswerRow.tsx';
import type { PositionAnswerRowTone } from '@/shared/widgets/PositionAnswerCard/PositionAnswerRow.tsx';

interface ReportPositionItemProps {
    item: WorkItemAnswerDto;
}

const status = (correct: boolean): PositionAnswerStatus => (correct ? 'correct' : 'wrong');
const tone = (correct: boolean): PositionAnswerRowTone => (correct ? 'correct' : 'wrong');

/** Карточка пункта отчёта на общей разметке PositionAnswerCard: утверждение matching или «Пункт N». */
export function ReportPositionItem({ item }: ReportPositionItemProps) {
    const isMatching = item.mechanic === 'MATCHING';
    // Утверждение matching: настоящий номер пункта + его текст (data.text); для остальных
    // форматов — «Пункт N» и prompt, как раньше.
    const statementText = isMatching ? parseMatchingData(item.data)?.text ?? null : null;

    if (isMatching) {
        // «Лишнее» утверждение: эталона нет (correctAnswer = null) — без вердикта и ответов.
        const isExtra = item.correctAnswer == null;

        return (
            <PositionAnswerCard
                header={`Утверждение ${item.position + 1}`}
                status={isExtra ? 'neutral' : status(item.correct)}
                badge={isExtra ? 'Лишнее' : undefined}
                prompt={statementText ?? undefined}
            >
                <TaskItemExplanation data={item.data} />
                {(!isExtra || item.studentAnswer != null) && (
                    <>
                        {/* У «лишнего» ввод ученика показывается нейтрально: это его реальный
                            ввод (например «6E» при опечатке), а не проверяемый ответ. */}
                        <PositionAnswerRow
                            label="Ответ ученика:"
                            value={item.studentAnswer ?? '—'}
                            tone={isExtra ? 'none' : tone(item.correct)}
                        />
                        {!isExtra && !item.correct && (
                            <PositionAnswerRow label="Правильный:" value={item.correctAnswer} tone="correct" />
                        )}
                    </>
                )}
            </PositionAnswerCard>
        );
    }

    return (
        <PositionAnswerCard header={`Пункт ${item.position + 1}`} status={status(item.correct)} prompt={item.prompt ?? undefined}>
            <TaskItemExplanation data={item.data} />
            <PositionAnswerRow label="Ответ ученика:" value={item.studentAnswer ?? '—'} tone={tone(item.correct)} />
            {!item.correct && item.correctAnswer != null && (
                <PositionAnswerRow label="Правильный:" value={item.correctAnswer} tone="correct" />
            )}
        </PositionAnswerCard>
    );
}
