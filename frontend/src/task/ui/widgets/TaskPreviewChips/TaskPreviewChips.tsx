import { EXAM_TYPE_OPTIONS } from '@/task/types';
import { mechanicChipLabel } from '@/task/utils';
import type { TaskPreviewChipsProps } from './types';
import styles from './TaskPreviewChips.module.scss';

// Чипы задания (грамматические типы → темы → механика → Mixed → курсы) — один и тот же вид
// и порядок и в превью-карточке списка банка (TasksBankView), и на странице просмотра
// задания (TaskDetailView). Механику задания показываем чипом один раз — вверху,
// в пунктах её не дублируем. Источник задания — НЕ чип: он рендерится отдельной серой
// строкой (TaskSourceLine) там, где он нужен.
const EXAM_LABEL: Record<string, string> = Object.fromEntries(EXAM_TYPE_OPTIONS.map((o) => [o.value, o.label]));

export function TaskPreviewChips({ grammarTypes, topics, mechanic, examMechanicName, isMixed, levels, examType, courseNames }: TaskPreviewChipsProps) {

    return (
        <div className={styles.tags}>
            {(levels ?? []).map((level) => (
                <span key={`lv-${level}`} className={styles.tag}>
                    {level}
                </span>
            ))}
            {examType && examType !== 'NONE' && <span className={styles.tag}>{EXAM_LABEL[examType] ?? examType}</span>}
            {grammarTypes.map((type) => (
                <span key={`tt-${type.id}`} className={styles.tag}>
                    {type.name}
                </span>
            ))}
            {topics.map((topic) => (
                <span key={`tp-${topic.id}`} className={styles.tag}>
                    {topic.name}
                </span>
            ))}
            {mechanic && (
                <span className={styles.tag}>
                    {mechanicChipLabel(mechanic, examMechanicName)}
                </span>
            )}
            {isMixed && <span className={`${styles.tag} ${styles.mixedTag}`}>Mixed</span>}
            {(courseNames ?? []).map((name, i) => (
                <span key={`cr-${i}`} className={styles.tag}>
                    {name}
                </span>
            ))}
        </div>
    );
}
