import { plainTextToRichTextHtml } from '@/shared/utils';
import { TranscriptionStatus } from '@/speaking/types';
import type { AudioTranscriptionDto } from '@/speaking/types';

/** Подписи статусов автоматической расшифровки — блок «Ответ ученика» в форме проверки. */
export const TRANSCRIPTION_STATUS_LABELS: Record<TranscriptionStatus, string> = {
    [TranscriptionStatus.PENDING]: 'Расшифровка ждёт очереди',
    [TranscriptionStatus.IN_PROGRESS]: 'Идёт расшифровка записи',
    [TranscriptionStatus.READY]: 'Расшифровка готова',
    [TranscriptionStatus.FAILED]: 'Не удалось расшифровать запись',
};

/** Надписи вместо плеера, когда записи у работы нет. */
export const RECORDING_MISSING_LABELS = {
    /** Аудио сдано вне сайта либо запись была недоступна ученику. */
    offSite: 'Аудио отправлено вне сайта',
    /** Запись удалена ежемесячной очисткой. */
    purged: 'Аудио больше не хранится',
} as const;

/** Идёт ли расшифровка: форму проверки опрашиваем, пока она не закончится. */
export function isTranscriptionInProgress(transcription: AudioTranscriptionDto | null | undefined): boolean {
    return transcription?.status === TranscriptionStatus.PENDING
        || transcription?.status === TranscriptionStatus.IN_PROGRESS;
}

/** Черновик для поля «Расшифровка ответа»: текст готовой расшифровки как HTML с абзацами; '' — текста нет. */
export function transcriptionDraftHtml(transcription: AudioTranscriptionDto | null | undefined): string {
    if (transcription?.status !== TranscriptionStatus.READY || !transcription.text) return '';
    return plainTextToRichTextHtml(transcription.text);
}
