import { useEffect, useState } from 'react';
import { isRichTextBlank } from '@/shared/utils';
import { transcriptionDraftHtml } from '@/speaking/utils';
import type { SpeakingReviewFormDto } from '@/speaking/types';

/**
 * Поле «Расшифровка ответа»: черновик автоматической расшифровки подставляется, только если
 * проверки ещё нет и поле пустое (в том числе когда расшифровка пришла после открытия страницы).
 * Сохранённая проверка автотекстом не заменяется; очищенное учителем поле не заполняется снова.
 */
export function useTranscriptDraft(form: SpeakingReviewFormDto) {
    const [transcriptHtml, setTranscriptHtml] = useState(form.review?.transcriptHtml ?? '');
    const [isDraftApplied, setIsDraftApplied] = useState(false);
    const draftHtml = form.review || isDraftApplied ? '' : transcriptionDraftHtml(form.transcription);

    useEffect(() => {
        if (!draftHtml || !isRichTextBlank(transcriptHtml)) return;
        setTranscriptHtml(draftHtml);
        setIsDraftApplied(true);
    }, [draftHtml, transcriptHtml]);

    return { transcriptHtml, setTranscriptHtml, isDraft: isDraftApplied };
}
