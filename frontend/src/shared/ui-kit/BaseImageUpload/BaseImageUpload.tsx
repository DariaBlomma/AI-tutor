import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel.tsx';
import { useImageFileUpload } from '@/shared/hooks';
import { formatFileSize } from '@/shared/utils';
import {
    IMAGE_FILE_ACCEPT,
    IMAGE_FILE_ACCEPT_WITH_SVG,
    IMAGE_FILE_MAX_SIZE_MB,
} from '@/shared/data';
import type { BaseImageUploadProps } from '@/shared/types';
import styles from './BaseImageUpload.module.scss';

// Поле загрузки картинки на сервер (материал задания): выбор файла, прогресс, имя и размер
// загруженного, «Заменить» и «Убрать». Без доменной логики: форма получает готовый URL файла
// (onUploaded) и работает дальше с ним. Ошибку поля рендерит само поле, как остальные инпуты ui-kit.
export function BaseImageUpload({
    value,
    label,
    isRequired,
    error,
    disabled = false,
    allowSvg = false,
    onUploaded,
    onRemoved,
    onUploadingChange,
}: BaseImageUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const { state, upload, remove } = useImageFileUpload({
        value,
        onUploaded,
        onRemoved,
        onUploadingChange,
        allowSvg,
    });
    const { status, file } = state;

    // Файл в поле: грузится на сервер, уже загружен или остался в форме после сбоя замены.
    const hasFile = status === 'uploading' || ((status === 'done' || status === 'error') && Boolean(value || file));
    const message = error ?? state.error;

    const pick = () => inputRef.current?.click();

    const handlePick = (event: ChangeEvent<HTMLInputElement>) => {
        const picked = event.target.files?.[0];
        // Сброс, чтобы то же имя файла можно было выбрать повторно (иначе change не сработает).
        event.target.value = '';
        if (picked) upload(picked);
    };

    return (
        <div className={styles.field}>
            <FormFieldLabel label={label} isRequired={isRequired} />
            <input
                ref={inputRef}
                type="file"
                accept={allowSvg ? IMAGE_FILE_ACCEPT_WITH_SVG : IMAGE_FILE_ACCEPT}
                className={styles.input}
                disabled={disabled || status === 'uploading'}
                onChange={handlePick}
            />

            {hasFile ? (
                <>
                    <div className={styles.file}>
                        <span className={styles.fileName} title={file?.originalFilename}>
                            {file?.originalFilename ?? 'Загруженный файл'}
                        </span>
                        <span className={styles.fileSize}>
                            {status === 'uploading' ? `${state.progress}%` : file ? formatFileSize(file.sizeBytes) : ''}
                        </span>
                    </div>
                    {status === 'uploading' && (
                        <div
                            className={styles.progress}
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={state.progress}
                        >
                            <div className={styles.progressFill} style={{ width: `${state.progress}%` }} />
                        </div>
                    )}
                    {status !== 'uploading' && !disabled && (
                        <div className={styles.actions}>
                            <button type="button" className={styles.actionBtn} onClick={pick}>
                                Заменить
                            </button>
                            <button type="button" className={`${styles.actionBtn} ${styles.removeBtn}`} onClick={remove}>
                                Убрать
                            </button>
                        </div>
                    )}
                </>
            ) : status === 'loading' ? (
                <div className={styles.hint}>Загружаем информацию о файле…</div>
            ) : (
                <>
                    <button type="button" className={styles.pickBtn} disabled={disabled} onClick={pick}>
                        Выбрать файл
                    </button>
                    <div className={styles.hint}>
                        {allowSvg ? 'JPEG, PNG, WebP или SVG' : 'JPEG, PNG или WebP'}, до {IMAGE_FILE_MAX_SIZE_MB} МБ
                    </div>
                </>
            )}

            {message && <div className={styles.error}>{message}</div>}
        </div>
    );
}
