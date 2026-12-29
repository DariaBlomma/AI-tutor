// Упражнение «текст с пропусками» (Part 3 урока): банк слов, два типа пропусков
// (слово из банка / глагол в правильной форме), проверка onChange/onBlur на фронте.

/** Тип пропуска: слово из банка или глагол в правильной форме. */
export enum GapKind {
    BANK = 'BANK',
    VERB = 'VERB',
}

/** Статус пропуска: пустой; корректный (по ходу ввода); некорректный после blur; иначе ждёт blur. */
export enum GapStatus {
    EMPTY = 'EMPTY',
    PENDING = 'PENDING',
    CORRECT = 'CORRECT',
    INCORRECT = 'INCORRECT',
}

/** Тип сегмента текста упражнения. */
export enum GapSegmentKind {
    TEXT = 'text',
    GAP = 'gap',
}

/** Пропуск текста: правильные ответы живут только в данных и в интерфейс не выводятся. */
export interface GapItem {
    id: string;
    kind: GapKind;
    /** Допустимые ответы (нормализуются: регистр, пробелы, апостроф); варианты через список. */
    answers: string[];
}

/** Слово банка с переводом; зачёркивается, когда оно правильно вставлено в пропуск. */
export interface WordBankEntry {
    id: string;
    word: string;
    translation: string;
}

/** Сегмент текста упражнения: фрагмент текста или пропуск (с подсказкой в скобках). */
export interface GapTextSegment {
    kind: GapSegmentKind;
    value?: string;
    gapId?: string;
    hint?: string;
}

/** Тексты и содержимое упражнения «текст с пропусками» (без внутренних заголовков —
 *  секцию озаглавливает урок; банк и текст различаются стилем и подсказками). */
export interface GapTextExerciseContent {
    /** Инструкция к банку — только когда банк есть (у упражнений только с глаголами нет). */
    bankInstruction?: string;
    textInstruction: string;
    /** Абзацы с маркерами пропусков {[gapId]} или {[gapId|подсказка]}. */
    paragraphs: string[];
}

/** Пропсы переиспользуемого упражнения «текст с пропусками». */
export interface GrammarGapTextExerciseProps {
    content: GapTextExerciseContent;
    gaps: GapItem[];
    /** Банк слов не обязателен: упражнение может быть только с глагольными пропусками. */
    bank?: WordBankEntry[];
}

/** Пропсы переиспользуемого банка слов с зачёркиванием использованных слов. */
export interface GrammarWordBankProps {
    entries: WordBankEntry[];
    /** Нормализованные слова, уже правильно вставленные хотя бы в один пропуск. */
    usedWords: string[];
}
