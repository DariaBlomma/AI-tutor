import { useState } from 'react';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseRichTextEditor } from '@/shared/ui-kit/BaseRichTextEditor/BaseRichTextEditor.tsx';
import { isRichTextBlank } from '@/shared/utils';
import { validateSpeakingScore } from '@/speaking/utils';
import { useTranscriptDraft } from '@/speaking/hooks';
import { SpeakingMarkupLegend } from '@/speaking/ui/base/SpeakingMarkupLegend/SpeakingMarkupLegend.tsx';
import type { SpeakingReviewFormProps } from '@/speaking/types';
import styles from './SpeakingReviewForm.module.scss';

// Форма проверки учителем устной работы: расшифровка (обязательная, размечается цветами
// по легенде), баллы (обязательные, целые 0..maxScore) и комментарий (необязательный).
// Пока работа не проверена, в расшифровку подставляется черновик авторасшифровки записи.
// Легенда и инструкция по расцветке — до расшифровки. Сохранение доступно только при
// заполненных обязательных полях.
export function SpeakingReviewForm({ form, onSave, isSaving, saveError }: SpeakingReviewFormProps) {
    const { transcriptHtml, setTranscriptHtml, isDraft } = useTranscriptDraft(form);
    const [scoreInput, setScoreInput] = useState(form.review?.score != null ? String(form.review.score) : '');
    // Поле «Ошибки» скрыто (решение пользователя 21.12.2026). Состояние сохранено как есть:
    // уже размеченные ошибки при пересохранении не затираются, а возврат поля — одна раскомментация.
    const [errorsHtml] = useState(form.review?.errorsHtml ?? '');
    const [commentHtml, setCommentHtml] = useState(form.review?.commentHtml ?? '');
    const [showErrors, setShowErrors] = useState(false);

    const transcriptError = isRichTextBlank(transcriptHtml) ? 'Заполните расшифровку ответа' : null;
    const scoreError = validateSpeakingScore(scoreInput, form.maxScore);
    const canSave = !transcriptError && !scoreError;

    const handleSave = async () => {
        setShowErrors(true);
        if (!canSave) return;
        await onSave({
            transcriptHtml,
            score: Number(scoreInput.trim()),
            errorsHtml: isRichTextBlank(errorsHtml) ? null : errorsHtml,
            commentHtml: isRichTextBlank(commentHtml) ? null : commentHtml,
        });
    };

    return (
        <div className={styles.form}>
            <div className={styles.sectionTitle}>Проверка</div>

            {/* Инструкция по расцветке и легенда — до расшифровки: учитель сразу видит, что и какими цветами размечать */}
            <div className={styles.hint}>
                Разметьте расшифровку ответа цветами по легенде: цвет — тип ошибки.
            </div>
            <SpeakingMarkupLegend />

            <div className={styles.field}>
                {isDraft && (
                    <div className={styles.draftHint}>
                        Черновик собран автоматически по записи — сверьте его с аудио.
                    </div>
                )}
                <BaseRichTextEditor
                    label="Расшифровка ответа"
                    isRequired
                    withColorPalette
                    value={transcriptHtml}
                    error={showErrors && transcriptError ? transcriptError : undefined}
                    placeholder="Текст устного ответа ученика"
                    onChange={setTranscriptHtml}
                />
            </div>

            <div className={styles.field}>
                <BaseInputText
                    label={`Баллы (от 0 до ${form.maxScore ?? '—'})`}
                    isRequired
                    variant="full"
                    inputMode="numeric"
                    value={scoreInput}
                    error={showErrors && scoreError ? scoreError : undefined}
                    placeholder="Например: 4"
                    onChange={(e) => setScoreInput(e.target.value)}
                />
            </div>

            <div className={styles.field}>
                <BaseRichTextEditor
                    label="Комментарий"
                    withColorPalette
                    value={commentHtml}
                    placeholder="Комментарий к ответу (необязательно)"
                    onChange={setCommentHtml}
                />
            </div>

            {/* Поле «Ошибки» скрыто (решение пользователя 21.12.2026). При возврате: вернуть
                setter в useState errorsHtml и добавить редактор «Ошибки» с withColorPalette
                (value={errorsHtml}, onChange=setErrorsHtml) перед «Комментарием». */}

            {saveError && <div className={styles.serverError}>{saveError}</div>}

            <div className={styles.actions}>
                <button type="button" className={styles.saveBtn} disabled={isSaving || !canSave} onClick={() => void handleSave()}>
                    {isSaving ? 'Сохранение...' : 'Сохранить проверку'}
                </button>
            </div>
        </div>
    );
}
