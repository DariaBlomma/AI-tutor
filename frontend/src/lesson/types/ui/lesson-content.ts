// Секции контента урока (lessons.content на бэке): дискриминатор type, свободный
// конструктор — секции любого типа в любом количестве, порядок задаёт учитель.
// Формат зеркалит валидатор бэкенда (LessonContentValidator) и README бэкенда
// («Формат контента урока»). Частицы повторно используют типы уже готовых компонентов.

import type {
    ConceptCheckSituation,
    ListeningStatement,
} from './lesson';
import type { LessonMeta } from '../models/lesson';
import type { GapItem, TenseAspect, TenseAxis, TenseCellPosition, TenseSentence } from '@/grammar/types';

/** Типы секций контента урока (зеркалят допустимые type валидатора бэкенда). */
export enum LessonSectionType {
    WARM_UP = 'WARM_UP',
    WORD_BANK = 'WORD_BANK',
    VOCAB_MATCHING = 'VOCAB_MATCHING',
    GAP_TEXT = 'GAP_TEXT',
    ILLUSTRATION = 'ILLUSTRATION',
    AUDIO = 'AUDIO',
    TRUE_FALSE = 'TRUE_FALSE',
    OPEN_QUESTIONS = 'OPEN_QUESTIONS',
    SPEAKING_TASK = 'SPEAKING_TASK',
    THEORY = 'THEORY',
    TENSES_TABLE = 'TENSES_TABLE',
    TASKS = 'TASKS',
}

/** Вопрос блока (warm up / открытые вопросы); content-версия без id — рендерер генерирует. */
export interface LessonQuestion {
    question: string;
    followUp?: string;
}

/** Секция с вопросами (WARM_UP и OPEN_QUESTIONS одинаковые по данным). */
export interface LessonQuestionsSection {
    type: LessonSectionType.WARM_UP | LessonSectionType.OPEN_QUESTIONS;
    title?: string;
    questions: LessonQuestion[];
}

/** Запись банка слов урока в контенте (транскрипция/перевод необязательны). */
export interface LessonContentBankEntry {
    word: string;
    transcription?: string;
    translation?: string;
}

/** Секция банка слов; действует на следующий за ней gap-текст. */
export interface LessonWordBankSection {
    type: LessonSectionType.WORD_BANK;
    title?: string;
    instruction: string;
    isPinned?: boolean;
    entries: LessonContentBankEntry[];
}

/** Секция «Concept Check: Match the Situation»; answers — скрытый ключ для учителя. */
export interface LessonVocabMatchingSection {
    type: LessonSectionType.VOCAB_MATCHING;
    title?: string;
    instruction: string;
    situations: Omit<ConceptCheckSituation, 'id'>[];
    answers: string[];
}

/** Секция текста с пропусками (грамматические VERB и лексические BANK). */
export interface LessonGapTextSection {
    type: LessonSectionType.GAP_TEXT;
    title?: string;
    textInstruction: string;
    bankInstruction?: string;
    paragraphs: string[];
    gaps: GapItem[];
}

/** Секция-иллюстрация: картинка (загрузка на сервер) с необязательной подписью. */
export interface LessonIllustrationSection {
    type: LessonSectionType.ILLUSTRATION;
    title?: string;
    imageUrl: string;
    caption?: string;
}

/** Секция аудио: плеер + расшифровка (массив абзацев). */
export interface LessonAudioSection {
    type: LessonSectionType.AUDIO;
    title?: string;
    audioUrl: string;
    transcript?: string[];
}

/** Ответ True/False в контенте (без пояснения — оно нигде не выводится). */
export interface LessonTrueFalseAnswer {
    isTrue: boolean;
}

/** Секция упражнения True/False (драг утверждений у ученика уже готов). */
export interface LessonTrueFalseSection {
    type: LessonSectionType.TRUE_FALSE;
    title?: string;
    instruction: string;
    statements: ListeningStatement[];
    answers: Record<string, LessonTrueFalseAnswer>;
}

/** Шаг финального Speaking в контенте (без id — рендерер генерирует). */
export interface LessonSpeakingStep {
    label: string;
    text: string;
    hintWords: string[];
}

/** Секция финального Speaking-задания (шаги + hint words). */
export interface LessonSpeakingTaskSection {
    type: LessonSectionType.SPEAKING_TASK;
    title?: string;
    instruction: string;
    steps: LessonSpeakingStep[];
}

/** Элемент секции THEORY — снимок блока библиотеки (БД) на момент сохранения урока. */
export interface LessonTheoryDbItem {
    theoryId: number;
    theoryText: string;
    /** Картинки блока (канонические URL, минимум одна). */
    theoryImages: string[];
}

/**
 * Элемент секции THEORY — статическая тема из кода фронта (страница /grammar/$topicId):
 * рендерится компонентом TOPIC_THEORY, снимок не нужен — код авторитетен.
 */
export interface LessonTheoryStaticItem {
    staticTopicId: string;
}

export type LessonTheoryItem = LessonTheoryDbItem | LessonTheoryStaticItem;

/**
 * Секция теории: грамматический тип + выбор блоков библиотеки картинками (можно
 * несколько). Снимки резолвятся на бэке при сохранении урока — ученик получает
 * самодостаточный контент.
 */
export interface LessonTheorySection {
    type: LessonSectionType.THEORY;
    title?: string;
    grammarTypeId: number;
    items: LessonTheoryItem[];
}

/** Конфиг ячейки фиксированной сетки таблицы времён (заголовки/цвета — пресет рендерера). */
export interface LessonTenseCellConfig {
    axis: TenseAxis;
    aspect: TenseAspect;
    /** Можно ли перетащить предложение в эту ячейку. */
    droppable: boolean;
    /** Подсветка-подсказка (столбец Present в уроке 1). */
    highlighted: boolean;
}

/** Секция «Таблица времён»: предложения раскладываются по ячейкам фиксированной сетки. */
export interface LessonTensesTableSection {
    type: LessonSectionType.TENSES_TABLE;
    title?: string;
    instruction?: string;
    cells: LessonTenseCellConfig[];
    sentences: TenseSentence[];
    answers: Record<string, TenseCellPosition>;
}

/** Секция «Задания из банка»: id заданий текущей БД. */
export interface LessonTasksSection {
    type: LessonSectionType.TASKS;
    title?: string;
    taskIds: number[];
}

export type LessonSection =
    | LessonQuestionsSection
    | LessonWordBankSection
    | LessonVocabMatchingSection
    | LessonGapTextSection
    | LessonIllustrationSection
    | LessonAudioSection
    | LessonTrueFalseSection
    | LessonSpeakingTaskSection
    | LessonTheorySection
    | LessonTensesTableSection
    | LessonTasksSection;

/** Документ контента урока: lessons.content (валидация — LessonContentValidator бэкенда). */
export interface LessonContentDocument {
    version: 1;
    sections: LessonSection[];
}

/** Пропсы блока теории из библиотеки (снимок блока — на момент сохранения урока). */
export interface LessonTheoryBlockProps {
    /** Картинки блока теории (одна или несколько). */
    imageUrls: string[];
    /** Абзацы описания (необязательные) — отображаются рядом с картинками. */
    paragraphs: string[];
}

/** Пропсы рендерера урока по контенту из БД (заменяет хардкод-вьюхи после пересборки). */
export interface LessonRendererViewProps {
    lesson: LessonMeta;
    content: LessonContentDocument;
}
