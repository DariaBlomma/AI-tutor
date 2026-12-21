import type { AudioUrlCheckStatus } from '@/shared/types';
import type { TaskAudioSource } from '@/task/types';

/** Пропсы блока вопросов устного «Диалог-расспроса» (speaking_questions): textarea, по одному вопросу на строку. */
export interface TaskSpeakingQuestionsFieldsProps {
    /** Вопросы по одному на строку (как утверждения matching). */
    value: string;
    onChange: (value: string) => void;
    error?: string;
    /** Вопросы заблокированы (задание уже назначено или решено). */
    disabled?: boolean;
}

/** Пропсы блока материала устного «Интервью» (speaking_interview): аудио + обязательная расшифровка записи. */
export interface TaskSpeakingInterviewFieldsProps {
    audioUrl: string;
    audioSource: TaskAudioSource;
    audioUploading: boolean;
    /** Расшифровка записи (tasks.context.transcript, HTML) — обязательна, редактируется всегда. */
    transcript: string;
    /** Ошибка аудио (не воспроизводится / не выбрано). */
    audioError?: string;
    audioCheckStatus?: AudioUrlCheckStatus;
    transcriptError?: string;
    disabled?: boolean;
    onAudioUrlChange: (url: string) => void;
    onAudioSourceChange: (source: TaskAudioSource) => void;
    onAudioUploadingChange: (uploading: boolean) => void;
    onAudioRemove: () => void;
    onTranscriptChange: (transcript: string) => void;
}
