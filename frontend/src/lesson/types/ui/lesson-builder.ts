// Типы конструктора урока (редакторы секций и карточка-обёртка).

import type { ReactNode } from 'react';

import type {
    LessonAudioSection,
    LessonGapTextSection,
    LessonIllustrationSection,
    LessonQuestionsSection,
    LessonSpeakingTaskSection,
    LessonTasksSection,
    LessonTensesTableSection,
    LessonTheorySection,
    LessonTrueFalseSection,
    LessonVocabMatchingSection,
    LessonWordBankSection,
} from '@/lesson/types';
import { LessonSectionType } from '@/lesson/types';
import type { LessonTheoryItem } from '@/lesson/types';
import type { LessonDetail } from '../models/lesson';

/** Карточка секции в конструкторе: селект типа, порядок и удаление, children — редактор. */
export interface LessonSectionCardProps {
    type: LessonSectionType;
    index: number;
    total: number;
    title?: string;
    onTypeChange: (type: LessonSectionType) => void;
    onTitleChange: (title: string) => void;
    onUp: () => void;
    onDown: () => void;
    onRemove: () => void;
    children: ReactNode;
}

/** Строка редактора секции (общий каркас): поля + кнопка удаления. */
export interface LessonEditorRowProps {
    children: ReactNode;
    onRemove: () => void;
    /** aria-label кнопки удаления. */
    removeLabel?: string;
}

/** Кнопка добавления строки/элемента в редакторе секции. */
export interface LessonEditorAddButtonProps {
    children: ReactNode;
    onClick: () => void;
}

/** Выбор картинки урока: встроенная библиотека схем (builtin:<id>) или загрузка своей. */
export interface LessonImagePickerProps {
    /** Текущее значение: «builtin:<id>» либо URL загруженного файла; '' — не выбрано. */
    value: string;
    label: string;
    isRequired?: boolean;
    error?: string;
    onSelected: (value: string) => void;
    onRemoved: () => void;
}

export interface LessonQuestionsSectionEditorProps {
    section: LessonQuestionsSection;
    onChange: (section: LessonQuestionsSection) => void;
}

export interface LessonWordBankSectionEditorProps {
    section: LessonWordBankSection;
    onChange: (section: LessonWordBankSection) => void;
}

export interface LessonVocabMatchingSectionEditorProps {
    section: LessonVocabMatchingSection;
    onChange: (section: LessonVocabMatchingSection) => void;
}

export interface LessonGapTextSectionEditorProps {
    section: LessonGapTextSection;
    onChange: (section: LessonGapTextSection) => void;
}

export interface LessonIllustrationSectionEditorProps {
    section: LessonIllustrationSection;
    onChange: (section: LessonIllustrationSection) => void;
}

export interface LessonAudioSectionEditorProps {
    section: LessonAudioSection;
    onChange: (section: LessonAudioSection) => void;
}

export interface LessonTrueFalseSectionEditorProps {
    section: LessonTrueFalseSection;
    onChange: (section: LessonTrueFalseSection) => void;
}

export interface LessonSpeakingTaskSectionEditorProps {
    section: LessonSpeakingTaskSection;
    onChange: (section: LessonSpeakingTaskSection) => void;
}

export interface LessonTheorySectionEditorProps {
    section: LessonTheorySection;
    /** Список блоков редактор загружает сам (useTheoryBlocks) — снимок пишется в секцию. */
    onChange: (section: LessonTheorySection) => void;
}

export interface LessonTensesTableSectionEditorProps {
    section: LessonTensesTableSection;
    onChange: (section: LessonTensesTableSection) => void;
}

export interface LessonTasksSectionEditorProps {
    section: LessonTasksSection;
    onChange: (section: LessonTasksSection) => void;
}

/** Пропсы блока теории в уроке: элементы секции THEORY. */
export interface LessonTheoryBlockProps {
    items: LessonTheoryItem[];
}

/** Пропсы страницы конструктора урока (lesson === null — режим создания). */
export interface LessonBuilderViewProps {
    lesson: LessonDetail | null;
    /** Курс для создания (в режиме редактирования берётся из lesson.courseId). */
    courseId: number;
}
