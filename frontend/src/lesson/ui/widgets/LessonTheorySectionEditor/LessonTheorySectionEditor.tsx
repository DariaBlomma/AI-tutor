import { useTaskRefs } from '@/task/hooks';
import { useTheoryBlocks } from '@/lesson/hooks';
import { staticTopicIdsForGrammarType } from '@/lesson/utils/lesson-content-render';
import { GRAMMAR_TOPICS, TOPIC_THEORY } from '@/grammar/data';
import { toImageUrl } from '@/shared/utils';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import type { LessonTheorySectionEditorProps, LessonTheoryItem } from '@/lesson/types';

import styles from './LessonTheorySectionEditor.module.scss';

// Редактор секции «Теория»: МУЛЬТИселект грамматических типов (несколько разных фото
// в одной секции) и под ним визуальный выбор картинок выбранных типов — и статические
// темы из кода фронта (TOPIC_THEORY), и блоки библиотеки из БД (снимки). Можно несколько.
export function LessonTheorySectionEditor({ section, onChange }: LessonTheorySectionEditorProps) {
    const refs = useTaskRefs();
    const { blocks, isLoading, error } = useTheoryBlocks();

    const typeOptions = refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }));
    const selectedTypeIds = section.grammarTypeIds;
    const typeBlocks = blocks.filter((block) => selectedTypeIds.includes(block.grammarTypeId));
    const staticTopics = GRAMMAR_TOPICS.filter((topic) => refs.grammarTypes
        .filter((type) => selectedTypeIds.includes(type.id))
        .some((type) => staticTopicIdsForGrammarType(type.name).includes(topic.id)));

    const selectedIds = new Set(section.items.map((item) => ('staticTopicId' in item ? `static:${item.staticTopicId}` : `db:${item.theoryId}`)));

    /** Типы, разрешённые после смены мультиселекта: статические темы и блоки БД по типам. */
    const changeTypes = (typeIds: number[]) => {
        const allowedStatic = new Set(
            refs.grammarTypes
                .filter((type) => typeIds.includes(type.id))
                .flatMap((type) => staticTopicIdsForGrammarType(type.name)),
        );
        // Блоки ещё не загружены — фильтрацию пропускаем (не терять выбранное вслепую).
        const blockTypeById = new Map(blocks.map((block) => [block.id, block.grammarTypeId]));
        const items = blocks.length === 0
            ? section.items
            : section.items.filter((item) => ('staticTopicId' in item
                ? allowedStatic.has(item.staticTopicId)
                : typeIds.includes(blockTypeById.get(item.theoryId) ?? -1)));
        onChange({ ...section, grammarTypeIds: typeIds, items });
    };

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
            <BaseSelectMulti
                label="Грамматические типы"
                options={typeOptions}
                value={selectedTypeIds.map(String)}
                onChange={(ids) => changeTypes(ids.map(Number))}
                placeholder={refs.isLoading ? 'Загружаем типы…' : 'Выберите типы'}
                maxVisibleChips={3}
            />
            {error && <div className={styles.error}>{error}</div>}
            {selectedTypeIds.length > 0 && isLoading && <p className={styles.hint}>Загружаем блоки…</p>}
            {selectedTypeIds.length > 0 && !isLoading && typeBlocks.length === 0 && staticTopics.length === 0 && (
                <p className={styles.hint}>Для выбранных типов пока нет теории — создайте блоки на вкладке «Теория».</p>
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
