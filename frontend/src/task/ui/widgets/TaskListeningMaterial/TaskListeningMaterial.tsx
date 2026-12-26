import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer.tsx';
import type { TaskListeningMaterialProps } from '@/task/types';
import styles from './TaskListeningMaterial.module.scss';

// Материал аудирования: аудио-плеер. Утверждения задания показываются нумерованным
// списком отдельно (из пунктов data.text) — на просмотре задания и экране ученика.
// В контрольной работе (controls=false) панель управления скрыта: ученик слышит аудио один раз.
export function TaskListeningMaterial({ audioUrl, title, audioRef, controls }: TaskListeningMaterialProps) {
    return (
        <div className={styles.wrapper}>
            <AudioPlayer src={audioUrl} title={title} audioRef={audioRef} controls={controls} />
        </div>
    );
}
