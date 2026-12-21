import type { CreateTaskFormState, TaskExamContext } from '@/task/types/forms.ts';

/** Источник аудио в форме задания: внешняя ссылка либо файл, загруженный на сервер. */
export type TaskAudioSource = 'link' | 'file';

/** Почему форма с аудио не отправляется: файл грузится, идёт проверка воспроизведения или аудио не воспроизводится. */
export type TaskAudioBlockReason = 'uploading' | 'checking' | 'error';

export interface TaskFormProps {
    /** Начальное состояние: пустая форма (создание) или предзаполненная карточка (редактирование). */
    initial: CreateTaskFormState;
    /** Режим редактирования: механика задания фиксируется (задаётся только при создании). */
    editMode?: boolean;
    /**
     * Задание уже назначено кому-то или кем-то решено (GET .../usage): пункты и текст материала
     * блокируются — править можно название, инструкцию, расшифровку записи, уровни, экзамен, темы,
     * грамматические типы. Бэкенд дублирует проверку на PUT (400).
     */
    itemsLocked?: boolean;
    /** Текст кнопки сохранения (отличается в режимах). */
    submitLabel: string;
    submittingLabel: string;
    isSubmitting: boolean;
    /** Сообщение об ошибке бэка (400 от TaskContentValidator, 403 и т.п.). */
    serverError: string | null;
    /** Отправка: форма + контекст экзамен-механики (для валидации и сборки payload). */
    onSubmit: (form: CreateTaskFormState, exam: TaskExamContext) => void;
    onCancel: () => void;
}
