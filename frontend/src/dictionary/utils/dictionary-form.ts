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

/** Минимум строк словаря «Новые слова»: перед вписыванием — мэтчинг знакомства, варианты собираются
 *  из словаря. Зеркалит VocabularyService.NEW_WORDS_MIN_SIZE бэка. */
export const DICTIONARY_NEW_WORDS_MIN_ROWS = 8;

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

/** Состояние формы редактирования из словаря: колонки для создания; строки с id — для построчного.
 *  Старые строки словаря (до миграции 048) могут не иметь транскрипции и перевода — бэк не
 *  сериализует null-поля: приводим к пустой строке, чтобы валидация и инпуты не падали. */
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
            transcription: word.transcription ?? '',
            translation: word.translation ?? '',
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

/** Число непустых строк столбца — подпись «Строк: N»; пустые строки (например, скрытые строки
 *  из вставки Excel) не считаются, чтобы подпись показывала настоящие слова. */
export function countVocabularyLines(text: string): number {
    return splitColumn(text).filter((line) => line !== '').length;
}

/** Все три столбца пустые — блок в короткой форме урока не сохраняется. */
export function isWordsInputEmpty(input: DictionaryWordsInput): boolean {
    return countVocabularyLines(input.wordsText) === 0
        && countVocabularyLines(input.transcriptionText) === 0
        && countVocabularyLines(input.translationText) === 0;
}

/**
 * Разбор трёх textarea в строки словаря: строка N слова = строка N транскрипции = строка N перевода.
 * Ряд, пустой во всех трёх полях, — пустая строка из вставки (скрытые строки Excel): он не создаёт
 * слово и не сдвигает пары. Частично заполненный ряд — ошибка с номером строки, строк нет: иначе
 * случайный пропуск в одном поле сдвинул бы строки остальных.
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
    const rows: VocabularyWordInput[] = [];
    for (let i = 0; i < words.length; i += 1) {
        const missing = [
            words[i] === '' ? 'слово' : null,
            transcriptions[i] === '' ? 'транскрипцию' : null,
            translations[i] === '' ? 'перевод' : null,
        ].filter((label): label is string => label !== null);
        if (missing.length === 3) {
            continue; // пустой ряд — не слово
        }
        if (missing.length > 0) {
            return { rows: null, error: `Строка ${i + 1}: не заполнено — ${missing.join(', ')}` };
        }
        rows.push({
            word: words[i],
            transcription: transcriptions[i],
            translation: translations[i],
        });
    }
    return { rows, error: null };
}

/** Столбец строк словаря → текст textarea (одна строка словаря = одна строка текста). */
export function joinVocabularyColumn(words: ReadonlyArray<VocabularyWordInput>, key: keyof VocabularyWordInput): string {
    return words.map((row) => row[key]).join('\n');
}

/** Проверка формы: название, курс, ученик индивидуального словаря и содержимое.
 *  Редактирование проверяет построчный список, создание — три колонки; «Новым словам» нужно
 *  минимум 8 строк (мэтчинг знакомства). */
export function validateDictionaryForm(state: DictionaryFormState, isEditMode = false): DictionaryFormErrors {
    const title = state.title.trim();
    let words: string | undefined;
    let rowCount: number;
    if (isEditMode) {
        words = validateDictionaryWordRows(state.wordRows);
        rowCount = state.wordRows.length;
    } else {
        const parse = parseVocabularyColumns(state.words);
        words = parse.error ?? undefined;
        rowCount = parse.rows?.length ?? 0;
    }
    if (words === undefined && state.mode === VocabularyMode.NEW_WORDS && rowCount < DICTIONARY_NEW_WORDS_MIN_ROWS) {
        words = `В словаре «Новые слова» должно быть не меньше ${DICTIONARY_NEW_WORDS_MIN_ROWS} слов`;
    }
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

/** Проверка построчного редактирования: в каждой строке все три поля, словарь не пустой. Поля —
 *  nullable с null-безопасным сравнением: у старых строк бэк не сериализует null (undefined). */
export function validateDictionaryWordRows(rows: ReadonlyArray<DictionaryWordRow>): string | undefined {
    if (rows.length === 0) {
        return 'Добавьте хотя бы одну строку';
    }
    for (let i = 0; i < rows.length; i += 1) {
        const missing = [
            (rows[i].word ?? '').trim() === '' ? 'слово' : null,
            (rows[i].transcription ?? '').trim() === '' ? 'транскрипцию' : null,
            (rows[i].translation ?? '').trim() === '' ? 'перевод' : null,
        ].filter((label): label is string => label !== null);
        if (missing.length > 0) {
            return `Строка ${i + 1}: не заполнено — ${missing.join(', ')}`;
        }
    }
    return undefined;
}

/** Строки редактирования → тело сохранения: пробелы обрезаны, id передаётся серверу как есть.
 *  Поля null-безопасны: у старых строк бэк не сериализует null-поля. */
export function buildWordRowsPayload(rows: ReadonlyArray<DictionaryWordRow>): VocabularyWordInput[] {
    return rows.map((row) => ({
        id: row.id ?? undefined,
        word: (row.word ?? '').trim(),
        transcription: (row.transcription ?? '').trim(),
        translation: (row.translation ?? '').trim(),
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
