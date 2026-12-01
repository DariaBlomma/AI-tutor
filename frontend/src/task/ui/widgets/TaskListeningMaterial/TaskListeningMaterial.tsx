import { AudioPlayer } from '@/shared/ui-kit/AudioPlayer/AudioPlayer';
import type { TaskListeningMaterialProps } from '@/task/types';
import styles from './TaskListeningMaterial.module.scss';

// Материал аудирования: аудио-плеер + список утверждений 1–N (если есть).
// Переиспользуется на просмотре задания и на экране прохождения учеником.
export function TaskListeningMaterial({ audioUrl, title, statements }: TaskListeningMaterialProps) {
    return (
        <div className={styles.wrapper}>
            <AudioPlayer src={audioUrl} title={title} />
            {statements && statements.length > 0 && (
                <ol className={styles.statements}>
                    {statements.map((statement, index) => (
                        <li key={index} className={styles.statement}>
                            <span className={styles.num}>{index + 1}</span>
                            <span className={styles.text}>{statement}</span>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}
