import { useState } from 'react';

import { AuthService } from '@/auth/services/AuthService.ts';
import { toImageUrl } from '@/shared/utils';
import { SectionTabs } from '@/shared/widgets/SectionTabs/SectionTabs.tsx';
import { COURSE_SECTION_TABS } from '@/course/data';
import { GRAMMAR_TOPICS, TOPIC_THEORY } from '@/grammar/data';
import { useTaskRefs } from '@/task/hooks';
import { BaseModal } from '@/shared/ui-kit/BaseModal/BaseModal.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { BaseSelectSingleCreatable } from '@/shared/ui-kit/BaseSelectSingleCreatable/BaseSelectSingleCreatable.tsx';
import { LessonTheoryForm } from '@/lesson/ui/widgets/LessonTheoryForm/LessonTheoryForm.tsx';
import { useTheoryBlocksPage } from '@/lesson/hooks';
import { staticTopicIdsForGrammarType } from '@/lesson/utils/lesson-content-render';

import styles from './LessonTheoryListView.module.scss';

// Страница «Теория» (таб внутри «Курсов», учитель): сингл-селект «Грамматический тип»
// (тот же справочник, что у заданий; без опции «Все типы»). Пока тип не выбран —
// подсказка; после выбора — сразу картинки этого типа: статические готовые темы
// (с бейджем «Готовая тема», ссылка на страницу темы) и картинки блоков из БД,
// описание — рядом с картинкой. Без карточек-обёрток; правка — не из этого экрана.
export function LessonTheoryListView() {
    const refs = useTaskRefs();
    const isAdmin = AuthService.hasAdminAccess();
    const {
        blocks,
        isLoading,
        error,
        formBlock,
        isFormOpen,
        isSaving,
        openCreateForm,
        closeForm,
        handleFormSubmit,
    } = useTheoryBlocksPage();

    const [selectedTypeId, setSelectedTypeId] = useState<string>('');

    const typeOptions = refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }));
    const selectedType = refs.grammarTypes.find((type) => String(type.id) === selectedTypeId) ?? null;

    // Статические темы для типа — общий матч по слагу/названию (lesson-content-render).
    const staticTopics = selectedType
        ? GRAMMAR_TOPICS.filter((topic) => staticTopicIdsForGrammarType(selectedType.name).includes(topic.id))
        : [];
    const dbBlocks = selectedType
        ? blocks.filter((block) => block.grammarTypeId === selectedType.id)
        : [];

    return (
        <div className={styles.page}>
            <SectionTabs items={COURSE_SECTION_TABS} />
            {/* Дропдаун типа и кнопка создания — в один ряд; селект ограничен разумной шириной. */}
            <div className={styles.header}>
                <div className={styles.typeSelect}>
                    {isAdmin ? (
                        <BaseSelectSingleCreatable
                            label="Грамматический тип"
                            options={typeOptions}
                            value={selectedTypeId}
                            onChange={setSelectedTypeId}
                            onCreate={(name) => refs.createGrammarType(name).then((created) => (created ? String(created.id) : null))}
                            placeholder="Выберите тип"
                            createLabel="грамматический тип"
                        />
                    ) : (
                        <BaseSelectSingle
                            label="Грамматический тип"
                            options={typeOptions}
                            value={selectedTypeId}
                            onChange={setSelectedTypeId}
                            placeholder="Выберите тип"
                            isClearable={false}
                        />
                    )}
                </div>
                <button type="button" className={styles.createBtn} onClick={openCreateForm}>
                    Создать теорию
                </button>
            </div>
            {error && <div className={styles.error}>{error}</div>}

            {!selectedType && <p className={styles.empty}>Выберите тип, чтобы увидеть теорию.</p>}
            {selectedType && (
                <section className={styles.section}>
                    {isLoading && <p className={styles.empty}>Загружаем блоки…</p>}
                    {!isLoading && staticTopics.length === 0 && dbBlocks.length === 0 && !error && (
                        <p className={styles.empty}>
                            Для этого типа пока нет теории. Создайте блок кнопкой «Создать теорию».
                        </p>
                    )}
                    <div className={styles.images}>
                        {staticTopics.map((topic) => {
                            const Theory = TOPIC_THEORY[topic.id];
                            return Theory ? <Theory key={topic.id} /> : null;
                        })}
                        {dbBlocks.map((block) => (
                            <div key={block.id} className={styles.imageItem}>
                                {block.images.map((url) => (
                                    <img
                                        key={url}
                                        src={toImageUrl(url)}
                                        alt="Theory illustration"
                                        className={styles.image}
                                    />
                                ))}
                                {block.text && <p className={styles.imageText}>{block.text}</p>}
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <BaseModal
                open={isFormOpen}
                onClose={closeForm}
                title={formBlock ? 'Редактировать блок' : 'Новый блок теории'}
                content={
                    <LessonTheoryForm
                        block={formBlock}
                        isSubmitting={isSaving}
                        error={error}
                        onSubmit={handleFormSubmit}
                        onCancel={closeForm}
                    />
                }
            />
        </div>
    );
}
