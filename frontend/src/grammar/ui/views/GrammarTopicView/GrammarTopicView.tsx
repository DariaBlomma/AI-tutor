import type { GrammarTopicViewProps } from '@/grammar/types';

import styles from './GrammarTopicView.module.scss';

// Страница теории по теме грамматики: заголовок и переиспользуемый блок теории (children).
export function GrammarTopicView({ topic, children }: GrammarTopicViewProps) {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>{topic.title}</h1>
            {children}
        </div>
    );
}
