import type { ExamFormatRules, ExamMechanicDropdownItem } from '@/task/types/models';
import type { AudioUrlCheckStatus } from '@/shared/types';
import type { TaskAudioSource } from './task-form.ts';

/**
 * Пропсы виджета полей экзамен-формата (layout=matching, аудирование):
 * аудио (ссылка или файл, загруженный на сервер) + расшифровка записи, утверждения (построчно)
 * и ответы одной строкой «1A 2B …». Для per_item полей здесь нет — они рендерятся карточками
 * пунктов в TaskForm.
 */
export interface TaskExamFormatFieldsProps {
    /** Выбранная экзамен-механика (для подписей/номера задания). */
    mechanic: ExamMechanicDropdownItem;
    /** Разобранные правила формата (layout/items/answer). */
    rules: ExamFormatRules;
    /** Аудио (обязателен для аудирования): URL ссылки либо канонический URL файла на сервере. */
    audioUrl: string;
    /** Откуда берётся аудио: внешняя ссылка («link») или файл, загруженный на сервер («file»). */
    audioSource: TaskAudioSource;
    /** Расшифровка записи (обязательна для аудирования; хранится для заданий рефлексии): HTML из rich-text редактора. */
    transcript: string;
    /** Утверждения 1–N — по одному утверждению на строку (становятся пунктами data.text). */
    statementsText: string;
    /** Ответы одной строкой пар «цифра+буква» (например 1A 2B 3C). */
    answersText: string;
    onAudioUrlChange: (value: string) => void;
    /** Смена источника аудио; на время загрузки файла переключение недоступно. */
    onAudioSourceChange: (source: TaskAudioSource) => void;
    /** Файл грузится на сервер: форма не отправляется, пока загрузка не закончится. */
    audioUploading: boolean;
    onAudioUploadingChange: (uploading: boolean) => void;
    /** Файл убран из поля загрузки: аудио в форме сбрасывается, источник меняется на ссылку. */
    onAudioRemove: () => void;
    onTranscriptChange: (value: string) => void;
    onStatementsTextChange: (value: string) => void;
    onAnswersTextChange: (value: string) => void;
    /** Ошибки полей (показываются после попытки отправки). */
    audioError?: string;
    /** Статус проверки доступности аудио по URL (хинты под полем). */
    audioCheckStatus?: AudioUrlCheckStatus;
    transcriptError?: string;
    statementsError?: string;
    answersError?: string;
    /**
     * Блокировка правки URL аудио, утверждений и ответов (задание назначено/решено).
     * Расшифровка записи не блокируется — её можно править всегда.
     */
    disabled?: boolean;
}
