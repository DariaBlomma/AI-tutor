import { useTaskRefs } from '@/task/hooks';
import { useTheoryBlocks } from '@/lesson/hooks';
import { toImageUrl } from '@/shared/utils';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import type {
    LessonTheoryDbItem,
    LessonTheorySectionEditorProps,
    LessonTheoryItem,
} from '@/lesson/types';

import styles from './LessonTheorySectionEditor.module.scss';

// Редактор секции «Теория»: МУЛЬТИселект грамматических типов (несколько разных фото
// в одной секции) и под ним визуальный выбор блоков библиотеки из БД (снимки) по
// выбранным типам. Можно несколько. Статические темы из кода фронта больше не
// предлагаются и не отображаются — теория только с бэка (файлы статики в коде остались).
export function LessonTheorySectionEditor({ section, onChange }: LessonTheorySectionEditorProps) {
    const refs = useTaskRefs();
    const { blocks, isLoading, error } = useTheoryBlocks();

    const typeOptions = refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }));
    const selectedTypeIds = section.grammarTypeIds;
    const typeBlocks = blocks.filter((block) => selectedTypeIds.includes(block.grammarTypeId));
    // Элементы со staticTopicId из старого контента в пикере не участвуют (отображение — только с бэка).
    const dbItems = section.items.filter((item): item is LessonTheoryDbItem => 'theoryId' in item);

    const selectedIds = new Set(dbItems.map((item) => `db:${item.theoryId}`));

    /** Типы сменились: остаются только блоки БД выбранных типов. */
    const changeTypes = (typeIds: number[]) => {
        // Блоки ещё не загружены — фильтрацию пропускаем (не терять выбранное вслепую).
        const blockTypeById = new Map(blocks.map((block) => [block.id, block.grammarTypeId]));
        const items = blocks.length === 0
            ? section.items
            : section.items.filter((item) => 'theoryId' in item
                && typeIds.includes(blockTypeById.get(item.theoryId) ?? -1));
        onChange({ ...section, grammarTypeIds: typeIds, items });
    };

    const toggleItem = (block: (typeof blocks)[number]) => {
        const key = `db:${block.id}`;
        if (selectedIds.has(key)) {
            onChange({
                ...section,
                items: section.items.filter((existing) => !('theoryId' in existing && existing.theoryId === block.id)),
            });
            return;
        }
        const item: LessonTheoryItem = {
            theoryId: block.id,
            theoryText: block.text ?? '',
            theoryImages: block.images,
        };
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
            {selectedTypeIds.length > 0 && !isLoading && typeBlocks.length === 0 && (
                <p className={styles.hint}>Для выбранных типов пока нет теории — создайте блоки на вкладке «Теория».</p>
            )}
            <div className={styles.grid}>
                {typeBlocks.map((block) => {
                    const key = `db:${block.id}`;
                    return (
                        <button
                            key={key}
                            type="button"
                            className={[styles.tile, selectedIds.has(key) ? styles.tileSelected : ''].join(' ')}
                            aria-pressed={selectedIds.has(key)}
                            onClick={() => toggleItem(block)}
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
            {dbItems.length > 0 && (
                <p className={styles.hint}>Выбрано блоков: {dbItems.length}</p>
            )}
        </div>
    );
}
