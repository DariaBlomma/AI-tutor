import { VocabularyMode, VocabularyScope } from '@/dictionary/types';
import type {
    DictionaryFormErrors,
    DictionaryFormState,
    DictionaryWordRow,
    DictionaryWordsInput,
    VocabularyColumnsParse,
    VocabularyDetail,
    VocabularySavePayload,
    VocabularyWordInput,
} from '@/dictionary/types';

/** Максимальная длина названия — как у колонки vocabularies.title. */
export const DICTIONARY_TITLE_MAX_LENGTH = 300;

/** Пустое состояние формы создания: тип «Общий», вид «Новые слова» по умолчанию. */
export const DICTIONARY_FORM_EMPTY_STATE: DictionaryFormState = {
    title: '',
    scope: VocabularyScope.SHARED,
    mode: VocabularyMode.NEW_WORDS,
    courseId: '',
    lessonId: '',
    studentIds: [],
    words: { wordsText: '', transcriptionText: '', translationText: '' },
    wordRows: [],
};

/** Состояние формы редактирования из словаря: колонки для создания; строки с id — для построчного. */
export function toDictionaryFormState(detail: VocabularyDetail): DictionaryFormState {
    return {
        title: detail.title,
        scope: detail.scope,
        mode: detail.mode,
        courseId: String(detail.courseId),
        lessonId: detail.lessonId != null ? String(detail.lessonId) : '',
        studentIds: detail.students.map((student) => String(student.id)),
        words: {
            wordsText: joinVocabularyColumn(detail.words, 'word'),
            transcriptionText: joinVocabularyColumn(detail.words, 'transcription'),
            translationText: joinVocabularyColumn(detail.words, 'translation'),
        },
        wordRows: detail.words.map((word) => ({
            id: word.id,
            word: word.word,
            transcription: word.transcription,
            translation: word.translation,
        })),
    };
}

/**
 * Строки одного столбца: пробелы обрезаны, пустые строки в конце отброшены, пустые внутри
 * сохраняются — иначе случайный пропуск в одном поле сдвинул бы строки остальных.
 */
function splitColumn(text: string): string[] {
    const lines = text.replace(/\r\n/g, '\n').split('\n').map((line) => line.trim());
    while (lines.length > 0 && lines[lines.length - 1] === '') {
        lines.pop();
    }
    return lines;
}

/** Число значимых строк столбца — подпись «Строк: N» под textarea. */
export function countVocabularyLines(text: string): number {
    return splitColumn(text).length;
}

/** Все три столбца пустые — блок в короткой форме урока не сохраняется. */
export function isWordsInputEmpty(input: DictionaryWordsInput): boolean {
    return countVocabularyLines(input.wordsText) === 0
        && countVocabularyLines(input.transcriptionText) === 0
        && countVocabularyLines(input.translationText) === 0;
}

/**
 * Разбор трёх textarea в строки словаря: строка N слова = строка N транскрипции = строка N перевода.
 * Расхождение числа строк или пустая ячейка внутри — ошибка с номером строки, строк нет.
 */
export function parseVocabularyColumns(input: DictionaryWordsInput): VocabularyColumnsParse {
    const words = splitColumn(input.wordsText);
    const transcriptions = splitColumn(input.transcriptionText);
    const translations = splitColumn(input.translationText);
    const counts = [words.length, transcriptions.length, translations.length];

    if (Math.max(...counts) === 0) {
        return { rows: null, error: 'Добавьте хотя бы одну строку' };
    }
    if (counts.some((count) => count !== words.length)) {
        return {
            rows: null,
            error: `Число строк не совпадает: слова — ${words.length}, транскрипции — ${transcriptions.length}, переводы — ${translations.length}`,
        };
    }
    for (let i = 0; i < words.length; i += 1) {
        const missing = [
            words[i] === '' ? 'слово' : null,
            transcriptions[i] === '' ? 'транскрипцию' : null,
            translations[i] === '' ? 'перевод' : null,
        ].filter((label): label is string => label !== null);
        if (missing.length > 0) {
            return { rows: null, error: `Строка ${i + 1}: не заполнено — ${missing.join(', ')}` };
        }
    }
    return {
        rows: words.map((word, i) => ({
            word,
            transcription: transcriptions[i],
            translation: translations[i],
        })),
        error: null,
    };
}

/** Столбец строк словаря → текст textarea (одна строка словаря = одна строка текста). */
export function joinVocabularyColumn(words: ReadonlyArray<VocabularyWordInput>, key: keyof VocabularyWordInput): string {
    return words.map((row) => row[key]).join('\n');
}

/** Проверка формы: название, курс, ученик индивидуального словаря и содержимое.
 *  Редактирование проверяет построчный список, создание — три колонки. */
export function validateDictionaryForm(state: DictionaryFormState, isEditMode = false): DictionaryFormErrors {
    const title = state.title.trim();
    const words = isEditMode
        ? validateDictionaryWordRows(state.wordRows)
        : (parseVocabularyColumns(state.words).error ?? undefined);
    return {
        title: title === ''
            ? 'Заполните название словаря'
            : (title.length > DICTIONARY_TITLE_MAX_LENGTH
                ? `Название — не длиннее ${DICTIONARY_TITLE_MAX_LENGTH} символов`
                : undefined),
        courseId: state.courseId === '' ? 'Выберите курс' : undefined,
        students: state.scope === VocabularyScope.INDIVIDUAL && state.studentIds.length !== 1
            ? 'Индивидуальный словарь — ровно один ученик'
            : undefined,
        words,
    };
}

/** Проверка построчного редактирования: в каждой строке все три поля, словарь не пустой. */
export function validateDictionaryWordRows(rows: ReadonlyArray<DictionaryWordRow>): string | undefined {
    if (rows.length === 0) {
        return 'Добавьте хотя бы одну строку';
    }
    for (let i = 0; i < rows.length; i += 1) {
        const missing = [
            rows[i].word.trim() === '' ? 'слово' : null,
            rows[i].transcription.trim() === '' ? 'транскрипцию' : null,
            rows[i].translation.trim() === '' ? 'перевод' : null,
        ].filter((label): label is string => label !== null);
        if (missing.length > 0) {
            return `Строка ${i + 1}: не заполнено — ${missing.join(', ')}`;
        }
    }
    return undefined;
}

/** Строки редактирования → тело сохранения: пробелы обрезаны, id передаётся серверу как есть. */
export function buildWordRowsPayload(rows: ReadonlyArray<DictionaryWordRow>): VocabularyWordInput[] {
    return rows.map((row) => ({
        id: row.id ?? undefined,
        word: row.word.trim(),
        transcription: row.transcription.trim(),
        translation: row.translation.trim(),
    }));
}

export function hasDictionaryFormErrors(errors: DictionaryFormErrors): boolean {
    return Object.values(errors).some((message) => message !== undefined);
}

/** Пейлоад сохранения из состояния формы и уже разобранных строк (форма должна пройти validateDictionaryForm). */
export function buildVocabularyPayload(
    state: DictionaryFormState,
    words: VocabularyWordInput[],
): VocabularySavePayload {
    return {
        title: state.title.trim(),
        scope: state.scope,
        mode: state.mode,
        courseId: state.courseId === '' ? undefined : Number(state.courseId),
        lessonId: state.lessonId === '' ? undefined : Number(state.lessonId),
        studentIds: state.studentIds.map(Number),
        words,
    };
}
