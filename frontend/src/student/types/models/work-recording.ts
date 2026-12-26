import type { RefObject } from 'react';
import type { RecorderOutput, RecorderState } from '@/shared/types';
import type { RecordingFlow } from '@/task/types';

/** Параметры хука useWorkRecording — они же пропсы панели записи (StudentRecordingPanel). */
export interface UseWorkRecordingParams {
    /** Как проходит запись в этой работе: режим, лимит, подготовка, досрочное завершение. */
    flow: RecordingFlow;
    /** Аудио задания (интервьюер) — в контрольной звучит вместе с записью; в тренировке не передаётся. */
    taskAudioRef?: RefObject<HTMLAudioElement | null>;
    /** Идёт отправка работы на проверку. */
    isSubmitting: boolean;
    /** Ошибка последней отправки на проверку. */
    submitError: string | null;
    /** Отправка на проверку: с готовой записью или без записи (null). */
    onSubmit: (recording: RecorderOutput | null) => void;
}

/** Результат useWorkRecording — состояние записи и действия панели. */
export interface UseWorkRecordingResult {
    state: RecorderState;
    /** Неотправленная запись: идёт запись или уже готова — уход со страницы требует подтверждения. */
    hasUnsaved: boolean;
    /** Готовая запись; null, пока записи нет. */
    recording: RecorderOutput | null;
    /** URL готовой записи для прослушивания (blob:); null, пока записи нет. */
    recordingUrl: string | null;
    /** Лимит для таймера, секунд: у интервью в контрольной — длительность аудио интервьюера (пока не известна — null). */
    timerLimitSeconds: number | null;
    /** Запросить микрофон и начать отсчёт подготовки: запись стартует сама. В контрольной вызывается при открытии задания. */
    start: () => Promise<void>;
    /** Остановить запись досрочно. */
    stop: () => void;
    /** Отправить готовую запись вручную — после неудачной автоотправки или в тренировке. */
    submitRecording: () => void;
    /** Сдать работу без записи. */
    submitWithoutRecording: () => void;
}
