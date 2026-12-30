// Опции селектов конструктора урока (зеркала enum'ов; подписи UI учителя — на русском).

import { LESSON_SECTION_TYPE_LABELS, LESSON_STYLE_LABELS } from '@/lesson/utils';
import { LessonSectionType, LessonStyle } from '@/lesson/types';

/** Типы секций для добавления в конструкторе. */
export const SECTION_TYPE_OPTIONS: ReadonlyArray<{ value: LessonSectionType; label: string }> =
    Object.values(LessonSectionType).map((type) => ({
        value: type,
        label: LESSON_SECTION_TYPE_LABELS[type],
    }));

/** Стили оформления урока. */
export const STYLE_OPTIONS: ReadonlyArray<{ value: LessonStyle; label: string }> =
    Object.values(LessonStyle).map((style) => ({
        value: style,
        label: LESSON_STYLE_LABELS[style],
    }));
