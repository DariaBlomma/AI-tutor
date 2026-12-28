// Словарики: два блока на странице урока — «Новые слова» и «Произношение» —
// сохраняются как два отдельных словаря, привязанных к уроку и к одному ученику.

import type { SectionTabItem } from '@/shared/widgets/SectionTabs/types';

/** Вид словарика (enum VocabularyKind на бэке). */
export type VocabularyKind = 'NEW_WORDS' | 'PRONUNCIATION';

/** Пейлоад сохранения словариков со страницы урока (строки — уже разбитые по строкам тексты). */
export interface CreateVocabulariesPayload {
    lessonId: number;
    studentId: number;
    /** Строки блока «Новые слова» (каждая строка textarea — элемент). */
    newWords: string[];
    /** Строки блока «Произношение». */
    pronunciations: string[];
}

/** Ответ бэка после создания (просмотр словарей — на следующем этапе). */
export interface VocabularyCreated {
    id: number;
    kind: VocabularyKind;
    title: string;
}

/** Пропсы формы словарика на странице урока (только для учителя). */
export interface DictionaryVocabularyFormProps {
    /** Урок, к которому привязываются словарики. */
    lessonId: number;
}

/** Пропсы страницы «Словари» (учитель: внутри Курсы, ученик: внутри ДЗ); табы — вторичное меню раздела. */
export interface DictionaryListViewProps {
    tabs?: ReadonlyArray<SectionTabItem>;
}
