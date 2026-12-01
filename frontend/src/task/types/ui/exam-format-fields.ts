import type { ExamFormatRules, ExamMechanicDropdownItem } from '@/task/types';
import type { AudioUrlCheckStatus } from '@/shared/types';

/**
 * Пропсы виджета полей экзамен-формата (pairs_input / sequence_input).
 * Для per_item полей здесь нет — они рендерятся карточками пунктов в TaskForm.
 */
export interface TaskExamFormatFieldsProps {
    /** Выбранная экзамен-механика (для подписей/номера задания). */
    mechanic: ExamMechanicDropdownItem;
    /** Разобранные правила формата (layout/answer/example). */
    rules: ExamFormatRules;
    /** URL аудио (обязателен для аудирования). */
    audioUrl: string;
    /** Утверждения 1–N (пары: список, с которым сопоставляют говорящих). */
    statements: string[];
    /** Ответ-последовательность пар «A3 B1 …» (pairs_input). */
    pairsAnswer: string;
    /** Ответ-последовательность цифр «2314» (sequence_input). */
    sequenceAnswer: string;
    onAudioUrlChange: (value: string) => void;
    onStatementChange: (index: number, value: string) => void;
    onPairsAnswerChange: (value: string) => void;
    onSequenceAnswerChange: (value: string) => void;
    /** Ошибки полей (показываются после попытки отправки). */
    audioError?: string;
    /** Статус проверки доступности аудио по URL (хинты под полем). */
    audioCheckStatus?: AudioUrlCheckStatus;
    statementsError?: string;
    answerError?: string;
    /** Блокировка правки (задание назначено/решено). */
    disabled?: boolean;
}
