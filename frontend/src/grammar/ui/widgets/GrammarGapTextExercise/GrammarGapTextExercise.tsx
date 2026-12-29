import { Fragment, useMemo, useState } from 'react';

import { GapKind, GapSegmentKind, GapStatus } from '@/grammar/types';
import type { GapItem, GrammarGapTextExerciseProps } from '@/grammar/types';
import { getGapStatus, getUsedBankWords, parseGapText } from '@/grammar/utils';
import { GrammarWordBank } from '@/grammar/ui/base/GrammarWordBank/GrammarWordBank.tsx';

import styles from './GrammarGapTextExercise.module.scss';

// Переиспользуемое упражнение «текст с пропусками»: банк слов (отдельный
// переиспользуемый блок GrammarWordBank) и текст с пропусками двух типов
// (слово из банка — пунктир, глагол — сплошная рамка). Проверка на фронте:
// onChange — зелёный сразу, красный — после blur. Правильные ответы приходят
// в данных и в интерфейс не выводятся.
export function GrammarGapTextExercise({ content, gaps, bank }: GrammarGapTextExerciseProps) {
    const [values, setValues] = useState<Record<string, string>>({});
    const [blurred, setBlurred] = useState<Record<string, boolean>>({});

    const usedWords = useMemo(() => getUsedBankWords(gaps, values), [gaps, values]);

    const handleChange = (gapId: string) => (value: string) => {
        setValues((prev) => ({ ...prev, [gapId]: value }));
    };

    const handleBlur = (gapId: string) => () => {
        setBlurred((prev) => ({ ...prev, [gapId]: true }));
    };

    const getStatusClass = (gap: GapItem) => {
        const status = getGapStatus(gap, values[gap.id] ?? '', blurred[gap.id] ?? false);
        if (status === GapStatus.CORRECT) {
            return styles.correct;
        }
        if (status === GapStatus.INCORRECT) {
            return styles.incorrect;
        }
        return '';
    };

    const renderGap = (gapId: string, hint?: string) => {
        const gap = gaps.find((item) => item.id === gapId);
        if (!gap) {
            return null;
        }
        const isBankGap = gap.kind === GapKind.BANK;
        return (
            <span className={styles.gapWrap}>
                {hint && <span className={styles.gapHint}>({hint})</span>}
                <input
                    className={[
                        styles.input,
                        isBankGap ? styles.inputBank : styles.inputVerb,
                        getStatusClass(gap),
                    ].join(' ')}
                    value={values[gap.id] ?? ''}
                    placeholder={isBankGap ? 'word' : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    aria-label={hint ? `Gap ${hint}` : `Gap ${gap.id}`}
                    onChange={(event) => handleChange(gap.id)(event.target.value)}
                    onBlur={handleBlur(gap.id)}
                />
            </span>
        );
    };

    const renderParagraph = (paragraph: string) => (
        <p className={styles.paragraph}>
            {parseGapText(paragraph).map((segment, index) => {
                if (segment.kind === GapSegmentKind.TEXT) {
                    return <span key={index}>{segment.value}</span>;
                }
                return <span key={index}>{renderGap(segment.gapId ?? '', segment.hint)}</span>;
            })}
        </p>
    );

    return (
        <div className={styles.exercise}>
            {content.bankInstruction !== undefined && <p className={styles.instruction}>{content.bankInstruction}</p>}
            {bank !== undefined && bank.length > 0 && (
                <GrammarWordBank entries={bank} usedWords={usedWords} />
            )}
            <p className={styles.instruction}>{content.textInstruction}</p>
            <div className={styles.text}>
                {content.paragraphs.map((paragraph, index) => (
                    <Fragment key={index}>{renderParagraph(paragraph)}</Fragment>
                ))}
            </div>
        </div>
    );
}
