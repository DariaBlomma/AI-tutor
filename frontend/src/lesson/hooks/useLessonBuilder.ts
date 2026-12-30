import { useCallback, useState } from 'react';

import { extractErrorMessage } from '@/core/api/utils/errors';
import { LessonService } from '@/lesson/services/LessonService.ts';
import { buildLessonContentJson, createEmptySection, moveSectionDown, moveSectionUp, parseLessonContent } from '@/lesson/utils';
import { validateLessonContent } from '@/lesson/utils/lesson-content-validation';
import { LessonStyle, LessonSectionType } from '@/lesson/types';
import type { LessonDetail, LessonSection } from '@/lesson/types';

export interface UseLessonBuilderResult {
    title: string;
    levels: string[];
    topicIds: number[];
    grammarTypeIds: number[];
    style: LessonStyle;
    sections: LessonSection[];
    /** Ошибка формы (сеть/сервер). */
    error: string | null;
    /** Ошибка контента секций — вычисляется из текущего состояния. */
    validationError: string | null;
    isSaving: boolean;
    setTitle: (title: string) => void;
    setLevels: (levels: string[]) => void;
    setTopicIds: (ids: number[]) => void;
    setGrammarTypeIds: (ids: number[]) => void;
    setStyle: (style: LessonStyle) => void;
    addSection: (type: LessonSectionType) => void;
    removeSection: (index: number) => void;
    updateSection: (index: number, section: LessonSection) => void;
    moveSectionUp: (index: number) => void;
    moveSectionDown: (index: number) => void;
    /**
     * Сохранение: валидация контента + POST (создание) или PUT (обновление).
     * Возвращает слаг сохранённого урока или null при ошибке.
     */
    save: () => Promise<string | null>;
}

    /**
     * Конструктор урока: мета + свободный список секций контента. Два режима:
     * lesson === null — создание (POST /teacher/lessons), иначе — обновление (PUT).
     * Контент инициализируется из lessons.content; пустой список секций невозможен —
     * при входе в конструктор одна секция уже добавлена (тип выбирается внутри неё).
     */
export function useLessonBuilder(lesson: LessonDetail | null, courseId: number): UseLessonBuilderResult {
    const [title, setTitle] = useState(lesson?.title ?? '');
    const [levels, setLevels] = useState<string[]>(lesson?.levels ?? []);
    const [topicIds, setTopicIds] = useState<number[]>(lesson?.topics.map((topic) => topic.id) ?? []);
    const [grammarTypeIds, setGrammarTypeIds] = useState<number[]>(lesson?.taskTypes.map((type) => type.id) ?? []);
    const [style, setStyle] = useState<LessonStyle>(lesson?.style ?? LessonStyle.CASUAL);
    // Первая секция уже добавлена при входе в конструктор (если контент пуст) —
    // тип выбирается внутри секции, любую секцию можно удалить.
    const [sections, setSections] = useState<LessonSection[]>(() => {
        const fromContent = parseLessonContent(lesson?.content ?? null)?.sections ?? [];
        return fromContent.length > 0 ? fromContent : [createEmptySection(LessonSectionType.WARM_UP)];
    });
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const validationError = validateLessonContent(sections);

    const addSection = useCallback((type: LessonSectionType) => {
        setSections((prev) => [...prev, createEmptySection(type)]);
    }, []);

    const removeSection = useCallback((index: number) => {
        setSections((prev) => prev.filter((_, i) => i !== index));
    }, []);

    const updateSection = useCallback((index: number, section: LessonSection) => {
        setSections((prev) => prev.map((item, i) => (i === index ? section : item)));
    }, []);

    const handleMoveUp = useCallback((index: number) => {
        setSections((prev) => moveSectionUp(prev, index));
    }, []);

    const handleMoveDown = useCallback((index: number) => {
        setSections((prev) => moveSectionDown(prev, index));
    }, []);

    const save = useCallback(async (): Promise<string | null> => {
        setError(null);
        if (validationError) {
            return null;
        }
        setIsSaving(true);
        try {
            const content = buildLessonContentJson(sections);
            if (lesson) {
                await LessonService.updateLesson(lesson.id, {
                    title: title.trim(),
                    levels,
                    topicIds,
                    taskTypeIds: grammarTypeIds,
                    style,
                    content,
                });
                return lesson.slug;
            }
            const created = await LessonService.createLesson({
                courseId,
                title: title.trim(),
                levels,
                topicIds,
                taskTypeIds: grammarTypeIds,
                style,
                content,
            });
            return created.slug;
        } catch (e) {
            setError(extractErrorMessage(e as Error));
            return null;
        } finally {
            setIsSaving(false);
        }
    }, [courseId, grammarTypeIds, lesson, levels, sections, style, title, topicIds, validationError]);

    return {
        title,
        levels,
        topicIds,
        grammarTypeIds,
        style,
        sections,
        error,
        validationError,
        isSaving,
        setTitle,
        setLevels,
        setTopicIds,
        setGrammarTypeIds,
        setStyle,
        addSection,
        removeSection,
        updateSection,
        moveSectionUp: handleMoveUp,
        moveSectionDown: handleMoveDown,
        save,
    };
}
