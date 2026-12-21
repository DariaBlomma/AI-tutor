import type { AudioUrlCheckStatus } from '@/shared/types';
import type { TaskAudioSource, TaskItemDraft } from '@/task/types';

/** Пропсы блока вопросов устного «Диалог-расспроса» (speaking_questions): пункты-вопросы без эталона. */
export interface TaskSpeakingQuestionsFieldsProps {
    /** Черновики пунктов-вопросов (форма уже собрала ровно rules.items.count). */
    items: TaskItemDraft[];
    /** Ошибки пунктов (id -> текст) из validateTaskForm. */
    itemErrors: Record<number, string>;
    /** Показать ошибки (после первой отправки формы). */
    showErrors?: boolean;
    /** Вопросы заблокированы (задание уже назначено или решено). */
    disabled?: boolean;
    onChange: (id: number, patch: Partial<TaskItemDraft>) => void;
}

/** Пропсы блока аудио устного «Интервью» (speaking_interview): ссылка или файл на сервере. */
export interface TaskSpeakingInterviewFieldsProps {
    audioUrl: string;
    audioSource: TaskAudioSource;
    audioUploading: boolean;
    /** Ошибка аудио (не воспроизводится / не выбрано). */
    audioError?: string;
    audioCheckStatus?: AudioUrlCheckStatus;
    disabled?: boolean;
    onAudioUrlChange: (url: string) => void;
    onAudioSourceChange: (source: TaskAudioSource) => void;
    onAudioUploadingChange: (uploading: boolean) => void;
    onAudioRemove: () => void;
}
