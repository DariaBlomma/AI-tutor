import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer';
import type { TaskListeningMaterialProps } from '@/task/types';
import styles from './TaskListeningMaterial.module.scss';

// Материал аудирования: аудио-плеер. Утверждения задания показываются нумерованным
// списком отдельно (из пунктов data.text) — на просмотре задания и экране ученика.
export function TaskListeningMaterial({ audioUrl, title }: TaskListeningMaterialProps) {
    return (
        <div className={styles.wrapper}>
            <AudioPlayer src={audioUrl} title={title} />
        </div>
    );
}
