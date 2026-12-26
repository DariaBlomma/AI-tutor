import { Link } from '@tanstack/react-router';
import { GRAMMAR_TOPICS } from '@/grammar/data';

import styles from './GrammarTopicsView.module.scss';

// Список тем грамматики: статичный реестр, открыт обеим ролям без проверки роли.
export function GrammarTopicsView() {
    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Грамматика</h1>
            <div className={styles.topics}>
                {GRAMMAR_TOPICS.map((topic) => (
                    <Link
                        key={topic.id}
                        to="/grammar/$topicId"
                        params={{ topicId: topic.id }}
                        className={styles.topicCard}
                    >
                        <div className={styles.topicTitle}>{topic.title}</div>
                        {topic.description && <div className={styles.topicDescription}>{topic.description}</div>}
                    </Link>
                ))}
            </div>
        </div>
    );
}
