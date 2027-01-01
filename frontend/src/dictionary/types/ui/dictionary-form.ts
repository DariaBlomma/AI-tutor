// Форма словаря (полная — создание/редактирование, короткая — на странице урока):
// состояние полей, ошибки, пропсы виджетов и результаты хуков.
import type {
    VocabularySavePayload,
    VocabularyWordInput,
    VocabularyMode,
    VocabularyScope,
} from '@/dictionary/types/models';
import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';

/** Три textarea содержимого: строка N каждого поля = строка N словаря (создание). */
export interface DictionaryWordsInput {
    wordsText: string;
    transcriptionText: string;
    translationText: string;
}

/** Строка редактирования: id привязывает её к записи словаря (прогресс при ней сохраняется). */
export interface DictionaryWordRow {
    /** null — строка добавлена в форме и станет новым словом. */
    id: number | null;
    word: string;
    transcription: string;
    translation: string;
}

/** Состояние полной формы; значения селектов — строки ('' = ничего не выбрано). */
export interface DictionaryFormState {
    title: string;
    scope: VocabularyScope;
    mode: VocabularyMode;
    courseId: string;
    lessonId: string;
    studentIds: string[];
    /** Создание: три колонки текстом. */
    words: DictionaryWordsInput;
    /** Редактирование: построчно, id — существующая запись, null — новое слово. */
    wordRows: DictionaryWordRow[];
}

/** Ошибки полной формы по полям; undefined — поле в порядке. */
export interface DictionaryFormErrors {
    title: string | undefined;
    courseId: string | undefined;
    students: string | undefined;
    words: string | undefined;
}

/** Результат разбора трёх столбцов: либо строки, либо текст ошибки с номером строки. */
export interface VocabularyColumnsParse {
    rows: VocabularyWordInput[] | null;
    error: string | null;
}

/** Пропсы страницы формы: без dictionaryId — создание, с ним — редактирование. */
export interface DictionaryFormViewProps {
    dictionaryId?: number;
}

/** Пропсы умной формы (виджет): виджет сам загружает словарь и сохраняет. */
export interface DictionaryFormProps {
    dictionaryId?: number;
}

/** Пропсы блока трёх textarea (глупый): значение целиком + частичная замена полей. */
export interface DictionaryWordsFieldsProps {
    value: DictionaryWordsInput;
    /** Текст ошибки разбора столбцов или null. */
    error: string | null;
    onChange: (patch: Partial<DictionaryWordsInput>) => void;
}

/** Пропсы построчного редактирования (глупый): список строк целиком, ошибка валидации. */
export interface DictionaryWordsRowsProps {
    rows: DictionaryWordRow[];
    /** Текст ошибки валидации строк или null. */
    error: string | null;
    onChange: (rows: DictionaryWordRow[]) => void;
}

/** Пропсы блока «Основная информация» (виджет: сам грузит опции курса, урока и учеников). */
export interface DictionaryInfoFieldsProps {
    state: DictionaryFormState;
    errors: DictionaryFormErrors;
    onChange: (patch: Partial<DictionaryFormState>) => void;
}

/** Результат хука состояния формы. */
export interface UseDictionaryFormResult {
    state: DictionaryFormState;
    errors: DictionaryFormErrors;
    /** true — редактирование (построчный вид), false — создание (три колонки). */
    isEditMode: boolean;
    /** Ошибки показываются только после первой попытки сохранения. */
    isSubmitted: boolean;
    /** Пометить форму как отправлявшуюся — с этого момента видны ошибки. */
    markSubmitted: () => void;
    setField: (patch: Partial<DictionaryFormState>) => void;
    setWords: (patch: Partial<DictionaryWordsInput>) => void;
    /** Заменить список строк редактирования целиком. */
    setWordRows: (rows: DictionaryWordRow[]) => void;
    /** Чистые строки словаря или null, если столбцы не сходятся (текст — в errors.words). */
    words: VocabularyWordInput[] | null;
    /** Загрузка словара в режиме редактирования. */
    isLoading: boolean;
    /** Текст ошибки загрузки или null. */
    loadError: string | null;
}

/** Результат хука сохранения формы. */
export interface UseSaveDictionaryResult {
    /** Создаёт (без id) или обновляет (с id) словарь; возвращает текст ошибки или null. */
    save: (payload: VocabularySavePayload, dictionaryId?: number) => Promise<string | null>;
    isSaving: boolean;
}

/** Результат хука опций учеников курса: назначить словарь можно только ученику, состоящему в курсе. */
export interface UseDictionaryCourseStudentsResult {
    options: ReadonlyArray<BaseSelectOption>;
    isLoading: boolean;
}

/** Один блок короткой формы урока: три textarea + его ошибка разбора. */
export interface LessonVocabularyBlock {
    value: DictionaryWordsInput;
    error: string | null;
    set: (patch: Partial<DictionaryWordsInput>) => void;
}

/** Результат хука короткой формы на странице урока. */
export interface UseLessonVocabularyFormResult {
    newWords: LessonVocabularyBlock;
    pronunciation: LessonVocabularyBlock;
    studentId: string;
    setStudentId: (studentId: string) => void;
    /** Опции селекта ученика и загрузка списка учеников. */
    studentOptions: ReadonlyArray<BaseSelectOption>;
    isStudentsLoading: boolean;
    /** Общая ошибка: не выбран ученик или оба блока пусты. */
    error: string | null;
    /** Названия сохранённых словариков (что ушло на сервер). */
    savedTitles: string[] | null;
    isSaving: boolean;
    handleSave: () => Promise<void>;
}
