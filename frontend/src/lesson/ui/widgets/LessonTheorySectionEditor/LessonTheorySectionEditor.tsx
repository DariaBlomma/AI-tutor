import { useTaskRefs } from '@/task/hooks';
import { useTheoryBlocks } from '@/lesson/hooks';
import { staticTopicIdsForGrammarType } from '@/lesson/utils/lesson-content-render';
import { GRAMMAR_TOPICS, TOPIC_THEORY } from '@/grammar/data';
import { toImageUrl } from '@/shared/utils';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import type { LessonTheorySectionEditorProps, LessonTheoryItem } from '@/lesson/types';

import styles from './LessonTheorySectionEditor.module.scss';

// Редактор секции «Теория»: дропдаун грамматического типа и под ним визуальный выбор
// картинок этого типа — и статических тем из кода фронта (их контент рендерится
// компонентами TOPIC_THEORY), и блоков библиотеки из БД (снимки). Можно несколько.
export function LessonTheorySectionEditor({ section, onChange }: LessonTheorySectionEditorProps) {
    const refs = useTaskRefs();
    const { blocks, isLoading, error } = useTheoryBlocks();

    const typeOptions = refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }));
    const selectedType = section.grammarTypeId > 0 ? String(section.grammarTypeId) : '';
    const typeBlocks = blocks.filter((block) => block.grammarTypeId === section.grammarTypeId);
    const staticTopics = refs.grammarTypes
        .filter((type) => String(type.id) === selectedType)
        .flatMap((type) => GRAMMAR_TOPICS.filter((topic) => staticTopicIdsForGrammarType(type.name).includes(topic.id)));

    const selectedIds = new Set(section.items.map((item) => ('staticTopicId' in item ? `static:${item.staticTopicId}` : `db:${item.theoryId}`)));

    const toggleItem = (key: string, item: LessonTheoryItem) => {
        if (selectedIds.has(key)) {
            const isStatic = key.startsWith('static:');
            onChange({
                ...section,
                items: section.items.filter((existing) => (
                    isStatic
                        ? !('staticTopicId' in existing && existing.staticTopicId === key.slice('static:'.length))
                        : !('theoryId' in existing && existing.theoryId.toString() === key.slice('db:'.length))
                )),
            });
            return;
        }
        onChange({ ...section, items: [...section.items, item] });
    };

    return (
        <div className={styles.list}>
            <BaseSelectSingle
                label="Грамматический тип"
                options={typeOptions}
                value={selectedType}
                onChange={(value) => onChange({ ...section, grammarTypeId: Number(value), items: [] })}
                placeholder={refs.isLoading ? 'Загружаем типы…' : 'Выберите тип'}
                isClearable={false}
            />
            {error && <div className={styles.error}>{error}</div>}
            {section.grammarTypeId > 0 && isLoading && <p className={styles.hint}>Загружаем блоки…</p>}
            {section.grammarTypeId > 0 && !isLoading && typeBlocks.length === 0 && staticTopics.length === 0 && (
                <p className={styles.hint}>Для этого типа пока нет теории — создайте блоки на вкладке «Теория».</p>
            )}
            <div className={styles.grid}>
                {staticTopics.map((topic) => {
                    const Theory = TOPIC_THEORY[topic.id];
                    const key = `static:${topic.id}`;
                    return Theory ? (
                        <button
                            key={key}
                            type="button"
                            className={[styles.tile, selectedIds.has(key) ? styles.tileSelected : ''].join(' ')}
                            aria-pressed={selectedIds.has(key)}
                            onClick={() => toggleItem(key, { staticTopicId: topic.id })}
                        >
                            <span className={styles.staticPreview}>
                                <Theory />
                            </span>
                        </button>
                    ) : null;
                })}
                {typeBlocks.map((block) => {
                    const key = `db:${block.id}`;
                    return (
                        <button
                            key={key}
                            type="button"
                            className={[styles.tile, selectedIds.has(key) ? styles.tileSelected : ''].join(' ')}
                            aria-pressed={selectedIds.has(key)}
                            onClick={() => toggleItem(key, {
                                theoryId: block.id,
                                theoryText: block.text ?? '',
                                theoryImages: block.images,
                            })}
                        >
                            <img
                                src={toImageUrl(block.images[0] ?? '')}
                                alt="Theory illustration"
                                className={styles.tileImage}
                            />
                        </button>
                    );
                })}
            </div>
            {section.items.length > 0 && (
                <p className={styles.hint}>Выбрано блоков: {section.items.length}</p>
            )}
        </div>
    );
}
