import type { AudioUrlCheckStatus } from '@/shared/types';
import { isServerAudioUrl } from '@/shared/utils';
import type { TaskAudioBlockReason, TaskAudioSource } from '@/task/types';

// Источник аудио в форме задания — внешняя ссылка или файл, загруженный на сервер:
// выбор режима по сохранённому значению и тексты состояний поля.

/** Режим поля аудио для сохранённого значения: файл на сервере распознаётся по каноническому URL. */
export function initialAudioSource(audioUrl: string): TaskAudioSource {
    return isServerAudioUrl(audioUrl) ? 'file' : 'link';
}

/** Аудио после смены источника: значение другого режима сбрасывается, своего — сохраняется. */
export function audioUrlForSource(source: TaskAudioSource, audioUrl: string): string {
    return isServerAudioUrl(audioUrl) === (source === 'file') ? audioUrl : '';
}

/** Подсказка под полем аудио, пока идёт проверка воспроизведения и когда аудио воспроизводится; иначе null. */
export function audioCheckHint(source: TaskAudioSource, status: AudioUrlCheckStatus): string | null {
    if (status !== 'checking' && status !== 'ok') return null;
    if (source === 'file') {
        return status === 'checking' ? 'Проверяем файл…' : '✓ Файл загружен и воспроизводится';
    }
    return status === 'checking' ? 'Проверяем ссылку…' : '✓ Ссылка работает';
}

/** Ошибка аудио, которое не воспроизводится (проба useAudioUrlCheck завершилась с error). */
export function audioCheckErrorMessage(source: TaskAudioSource): string {
    if (source === 'file') {
        return 'Файл не воспроизводится: возможно, он повреждён или в неподдерживаемом кодеке. Загрузите другой файл.';
    }
    return 'Ссылка не валидна: аудио не загружается. Проверьте, что файл доступен всем, у кого есть ссылка.';
}

/** Причина блокировки сохранения, пока аудио не готово. */
export function audioSubmitBlockedMessage(source: TaskAudioSource, reason: TaskAudioBlockReason): string {
    if (reason === 'uploading') {
        return 'Сохранение недоступно: дождитесь загрузки файла.';
    }
    if (source === 'file') {
        return reason === 'checking'
            ? 'Сохранение недоступно: дождитесь проверки файла.'
            : 'Сохранение недоступно: аудиофайл не воспроизводится — загрузите другой файл.';
    }
    return reason === 'checking'
        ? 'Сохранение недоступно: дождитесь завершения проверки ссылки.'
        : 'Сохранение недоступно: исправьте URL аудио — ссылка не работает.';
}
