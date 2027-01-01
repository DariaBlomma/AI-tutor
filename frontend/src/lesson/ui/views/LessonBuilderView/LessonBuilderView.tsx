import { useState } from 'react';

import { useRouter } from '@tanstack/react-router';

import { AuthService } from '@/auth/services/AuthService.ts';
import { LessonService } from '@/lesson/services';
import { useLessonBuilder } from '@/lesson/hooks';
import { useTaskRefs } from '@/task/hooks';
import type { LessonSection, LessonBuilderViewProps } from '@/lesson/types';
import { changeSectionType } from '@/lesson/utils';
import { STYLE_OPTIONS } from '@/lesson/data';
import { LessonSectionType, LessonStyle } from '@/lesson/types';
import { CEFR_LEVEL_OPTIONS } from '@/shared/data';
import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseConfirmModal } from '@/shared/ui-kit/BaseConfirmModal/BaseConfirmModal.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { BaseSelectMultiCreatable } from '@/shared/ui-kit/BaseSelectMultiCreatable/BaseSelectMultiCreatable.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { Loader } from '@/shared/ui-kit/Loader/Loader.tsx';
import { LessonSectionCard } from '@/lesson/ui/widgets/LessonSectionCard/LessonSectionCard.tsx';
import { LessonQuestionsSectionEditor } from '@/lesson/ui/widgets/LessonQuestionsSectionEditor/LessonQuestionsSectionEditor.tsx';
import { LessonWordBankSectionEditor } from '@/lesson/ui/widgets/LessonWordBankSectionEditor/LessonWordBankSectionEditor.tsx';
import { LessonVocabMatchingSectionEditor } from '@/lesson/ui/widgets/LessonVocabMatchingSectionEditor/LessonVocabMatchingSectionEditor.tsx';
import { LessonGapTextSectionEditor } from '@/lesson/ui/widgets/LessonGapTextSectionEditor/LessonGapTextSectionEditor.tsx';
import { LessonIllustrationSectionEditor } from '@/lesson/ui/widgets/LessonIllustrationSectionEditor/LessonIllustrationSectionEditor.tsx';
import { LessonAudioSectionEditor } from '@/lesson/ui/widgets/LessonAudioSectionEditor/LessonAudioSectionEditor.tsx';
import { LessonTrueFalseSectionEditor } from '@/lesson/ui/widgets/LessonTrueFalseSectionEditor/LessonTrueFalseSectionEditor.tsx';
import { LessonSpeakingTaskSectionEditor } from '@/lesson/ui/widgets/LessonSpeakingTaskSectionEditor/LessonSpeakingTaskSectionEditor.tsx';
import { LessonTheorySectionEditor } from '@/lesson/ui/widgets/LessonTheorySectionEditor/LessonTheorySectionEditor.tsx';
import { LessonTensesTableSectionEditor } from '@/lesson/ui/widgets/LessonTensesTableSectionEditor/LessonTensesTableSectionEditor.tsx';
import { LessonTasksSectionEditor } from '@/lesson/ui/widgets/LessonTasksSectionEditor/LessonTasksSectionEditor.tsx';

import styles from './LessonBuilderView.module.scss';

// Страница конструктора урока (только учитель): мета урока + свободный список секций
// контента с порядком. Сохранение — PUT /teacher/lessons/{id}; после успеха — возврат в курс.
// Правка и удаление — владельцу курса урока и админу (бэк это же проверяет, 403/400).
export function LessonBuilderView({ lesson, courseId }: LessonBuilderViewProps) {
    const builder = useLessonBuilder(lesson, courseId);
    const refs = useTaskRefs();
    const router = useRouter();
    const isTeacher = AuthService.hasTeacherAccess();
    const isAdmin = AuthService.hasAdminAccess();
    // lesson === null — режим создания: сохранить может любой учитель; иначе владелец или админ.
    const canManage = lesson == null || (isTeacher && AuthService.canManageResource(lesson.teacherId));
    // Валидация как в банке заданий: кнопка всегда активна, ошибки показываются по клику.
    const [showErrors, setShowErrors] = useState(false);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    // Ошибки мета-полей по клику «Сохранить» (контент секций валидирует validateLessonContent).
    const metaError = builder.title.trim() === ''
        ? 'Название урока обязательно'
        : builder.levels.length === 0
            ? 'Выберите хотя бы один уровень языка'
            : null;
    const visibleError = builder.error ?? (showErrors ? (metaError ?? builder.validationError) : null);

    const handleSave = async () => {
        setShowErrors(true);
        if (metaError || builder.validationError) {
            return;
        }
        const savedSlug = await builder.save();
        if (savedSlug) {
            await router.invalidate();
            router.navigate({ to: '/courses/$courseId', params: { courseId: String(courseId) } });
        }
    };

    // Удаление урока (владелец курса или админ): подтверждение -> DELETE -> возврат в курс.
    const handleDelete = async () => {
        if (!lesson) return;
        setIsDeleting(true);
        setDeleteError(null);
        try {
            await LessonService.deleteLesson(lesson.id);
            await router.invalidate();
            router.navigate({ to: '/courses/$courseId', params: { courseId: String(courseId) } });
        } catch (e) {
            setDeleteError(e instanceof Error ? e.message : 'Не удалось удалить урок.');
        } finally {
            setIsDeleting(false);
        }
    };

    const renderSection = (section: LessonSection, index: number) => {
        const onChange = (next: LessonSection) => builder.updateSection(index, next);
        const body = (() => {
            switch (section.type) {
                case LessonSectionType.WARM_UP:
                case LessonSectionType.OPEN_QUESTIONS:
                    return <LessonQuestionsSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.WORD_BANK:
                    return <LessonWordBankSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.VOCAB_MATCHING:
                    return <LessonVocabMatchingSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.GAP_TEXT:
                    return <LessonGapTextSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.ILLUSTRATION:
                    return <LessonIllustrationSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.AUDIO:
                    return <LessonAudioSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.TRUE_FALSE:
                    return <LessonTrueFalseSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.SPEAKING_TASK:
                    return <LessonSpeakingTaskSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.THEORY:
                    return <LessonTheorySectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.TENSES_TABLE:
                    return <LessonTensesTableSectionEditor section={section} onChange={onChange} />;
                case LessonSectionType.TASKS:
                    return <LessonTasksSectionEditor section={section} onChange={onChange} />;
                default:
                    return null;
            }
        })();
        return (
            <LessonSectionCard
                type={section.type}
                index={index}
                total={builder.sections.length}
                title={section.title}
                onTypeChange={(nextType) => builder.updateSection(index, changeSectionType(section, nextType))}
                onTitleChange={(title) => builder.updateSection(index, { ...section, title: title.trim() === '' ? undefined : title })}
                onUp={() => builder.moveSectionUp(index)}
                onDown={() => builder.moveSectionDown(index)}
                onRemove={() => builder.removeSection(index)}
            >
                {body}
            </LessonSectionCard>
        );
    };

    return (
        <div className={styles.page}>
            <h1 className={styles.title}>Конструктор урока</h1>
            {refs.isLoading && <Loader />}
            <div className={styles.meta}>
                <BaseInputText
                    label="Название урока"
                    isRequired
                    value={builder.title}
                    maxLength={200}
                    onChange={(e) => builder.setTitle(e.target.value)}
                />
                <BaseSelectMulti
                    label="Уровни языка"
                    isRequired
                    options={CEFR_LEVEL_OPTIONS}
                    value={builder.levels}
                    onChange={builder.setLevels}
                    placeholder="Выберите уровни (1–2)"
                    maxVisibleChips={2}
                />
                {/* Inline-создание темы — только админ (справочник общий, бэк отдаёт 403 не-админу). */}
                {isAdmin ? (
                    <BaseSelectMultiCreatable
                        label="Лексические темы"
                        options={refs.topics.map((topic) => ({ value: String(topic.id), label: topic.name }))}
                        value={builder.topicIds.map(String)}
                        onChange={(ids) => builder.setTopicIds(ids.map(Number))}
                        placeholder="Выберите темы или введите новую"
                        isClearable
                        createLabel="тему"
                        onCreate={(name) => refs.createTopic(name).then((created) => (created ? String(created.id) : null))}
                    />
                ) : (
                    <BaseSelectMulti
                        label="Лексические темы"
                        options={refs.topics.map((topic) => ({ value: String(topic.id), label: topic.name }))}
                        value={builder.topicIds.map(String)}
                        onChange={(ids) => builder.setTopicIds(ids.map(Number))}
                        placeholder="Выберите темы"
                        isClearable
                    />
                )}
                <BaseSelectMulti
                    label="Грамматические типы"
                    options={refs.grammarTypes.map((type) => ({ value: String(type.id), label: type.name }))}
                    value={builder.grammarTypeIds.map(String)}
                    onChange={(ids) => builder.setGrammarTypeIds(ids.map(Number))}
                    placeholder="Выберите типы"
                    maxVisibleChips={3}
                />
                <BaseSelectSingle
                    label="Стиль оформления"
                    options={STYLE_OPTIONS}
                    value={builder.style}
                    onChange={(value) => builder.setStyle(value as LessonStyle)}
                    isClearable={false}
                />
            </div>

            <div className={styles.sections}>
                {builder.sections.map((section, index) => (
                    <div key={index}>{renderSection(section, index)}</div>
                ))}
            </div>

            {/* Добавление секции: только кнопка — тип выбирается внутри новой секции. */}
            <button type="button" className={styles.addBtn} onClick={() => builder.addSection(LessonSectionType.WARM_UP)}>
                + Добавить секцию
            </button>

            {visibleError && <div className={styles.error}>{visibleError}</div>}
            {canManage ? (
                <div className={styles.footer}>
                    <button
                        type="button"
                        className={styles.save}
                        disabled={builder.isSaving}
                        onClick={handleSave}
                    >
                        {builder.isSaving ? 'Сохраняем…' : 'Сохранить урок'}
                    </button>
                    {/* Удаление — мягкое (слаг освобождается); подтверждение в модалке. Только у существующего урока. */}
                    {lesson != null && (
                        <button
                            type="button"
                            className={styles.deleteBtn}
                            disabled={isDeleting}
                            onClick={() => setIsConfirmOpen(true)}
                        >
                            Удалить урок
                        </button>
                    )}
                </div>
            ) : (
                <div className={styles.error}>Править этот урок может только его владелец (или админ).</div>
            )}
            {deleteError && <div className={styles.error}>{deleteError}</div>}
            <BaseConfirmModal
                open={isConfirmOpen}
                title="Удалить урок"
                text={`Удалить урок «${lesson?.title ?? ''}»? Задания урока останутся в банке и в курсе.`}
                confirmLabel={isDeleting ? 'Удаление…' : 'Удалить'}
                cancelLabel="Отмена"
                onConfirm={handleDelete}
                onCancel={() => setIsConfirmOpen(false)}
            />
        </div>
    );
}
