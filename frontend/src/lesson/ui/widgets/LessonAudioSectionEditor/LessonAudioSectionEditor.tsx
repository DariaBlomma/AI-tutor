import { BaseAudioUpload } from '@/shared/ui-kit/BaseAudioUpload/BaseAudioUpload.tsx';
import { BaseInputTextarea } from '@/shared/ui-kit/BaseInputTextarea/BaseInputTextarea.tsx';
import type { LessonAudioSectionEditorProps } from '@/lesson/types';

import styles from './LessonAudioSectionEditor.module.scss';

// Редактор секции аудио: загрузка файла на сервер (BaseAudioUpload) + расшифровка
// (каждая строка — абзац; расшифровка под кнопкой «Show transcript» в уроке).
export function LessonAudioSectionEditor({ section, onChange }: LessonAudioSectionEditorProps) {
    const updateTranscript = (text: string) => {
        const lines = text.split('\n');
        onChange({ ...section, transcript: lines.some((line) => line.trim() !== '') ? lines : undefined });
    };

    return (
        <div className={styles.list}>
            <BaseAudioUpload
                value={section.audioUrl}
                label="Аудио"
                isRequired
                onUploaded={(url) => onChange({ ...section, audioUrl: url })}
                onRemoved={() => onChange({ ...section, audioUrl: '' })}
            />
            <BaseInputTextarea
                label="Расшифровка (каждая строка — абзац, необязательно)"
                rows={6}
                value={(section.transcript ?? []).join('\n')}
                onChange={(e) => updateTranscript(e.target.value)}
                placeholder={'Interviewer: So, how do you celebrate New Year?…'}
            />
        </div>
    );
}
