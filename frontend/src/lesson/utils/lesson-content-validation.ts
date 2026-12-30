// Валидация контента урока на фронте — зеркало правил LessonContentValidator бэкенда.
// Конструктор показывает ошибку до отправки; бэк повторно валидирует (источник истины).
// Возвращает первое нарушение или null.

import type {
    LessonSection,
    LessonTensesTableSection,
} from '@/lesson/types';
import { LessonSectionType } from '@/lesson/types';

const MAX_SECTIONS = 60;
const MAX_ANSWER_LENGTH = 200;

const TENSE_AXES = new Set(['PAST', 'PRESENT', 'FUTURE']);
const TENSE_ASPECTS = new Set(['SIMPLE', 'CONTINUOUS', 'PERFECT', 'PERFECT_CONTINUOUS']);

/** Маркер пропуска в абзаце gap-текста: {[gapId]} или {[gapId|подсказка]}. */
const GAP_MARKER_PATTERN = /\{\[([^\]}]+)\]}/g;

export function validateLessonContent(sections: LessonSection[]): string | null {
    if (sections.length > MAX_SECTIONS) {
        return `Слишком много секций урока: максимум ${MAX_SECTIONS}`;
    }
    let hasWordBankBefore = false;
    for (let i = 0; i < sections.length; i += 1) {
        const section = sections[i];
        const where = `Секция ${i + 1} (${section.type})`;
        const error = validateSection(section, where, hasWordBankBefore);
        if (error !== null) {
            return error;
        }
        if (section.type === LessonSectionType.WORD_BANK) {
            hasWordBankBefore = true;
        }
    }
    return null;
}

function validateSection(section: LessonSection, where: string, hasWordBankBefore: boolean): string | null {
    switch (section.type) {
        case LessonSectionType.WARM_UP:
        case LessonSectionType.OPEN_QUESTIONS:
            return validateQuestions(section.questions, `${where}: вопросы`);
        case LessonSectionType.WORD_BANK:
            return validateWordBank(section, where);
        case LessonSectionType.VOCAB_MATCHING:
            return validateVocabMatching(section, where);
        case LessonSectionType.GAP_TEXT:
            return validateGapText(section, where, hasWordBankBefore);
        case LessonSectionType.ILLUSTRATION:
            return section.imageUrl.trim() === '' ? `${where}: выберите картинку` : null;
        case LessonSectionType.AUDIO:
            return section.audioUrl.trim() === '' ? `${where}: загрузите аудио` : null;
        case LessonSectionType.TRUE_FALSE:
            return validateTrueFalse(section, where);
        case LessonSectionType.SPEAKING_TASK:
            return validateSpeakingTask(section, where);
        case LessonSectionType.THEORY: {
            const grammarTypeIds = section.grammarTypeIds;
            if (!grammarTypeIds || grammarTypeIds.length === 0) {
                return `${where}: выберите хотя бы один грамматический тип`;
            }
            const items = section.items;
            if (items.length === 0) {
                return `${where}: выберите хотя бы один блок теории`;
            }
            return items.some((item) => ('staticTopicId' in item
                ? item.staticTopicId.trim() === ''
                : item.theoryImages.length === 0
                    || item.theoryImages.some((url) => url.trim() === '')
                    || !(item.theoryId > 0)))
                ? `${where}: у каждого блока должна быть хотя бы одна картинка`
                : null;
        }
        case LessonSectionType.TENSES_TABLE:
            return validateTensesTable(section, where);
        case LessonSectionType.TASKS:
            return section.taskIds.length === 0 ? `${where}: выберите хотя бы одно задание из банка` : null;
        default:
            return `${where}: неизвестный тип секции`;
    }
}

function validateQuestions(questions: { question: string }[], where: string): string | null {
    if (questions.length === 0) {
        return `${where} — добавьте хотя бы один вопрос`;
    }
    return questions.some((item) => item.question.trim() === '') ? `${where}: заполните текст каждого вопроса` : null;
}

function validateWordBank(section: { instruction: string; entries: { word: string }[] }, where: string): string | null {
    if (section.instruction.trim() === '') {
        return `${where}: заполните инструкцию`;
    }
    if (section.entries.length === 0) {
        return `${where} — добавьте хотя бы одно слово`;
    }
    return section.entries.some((entry) => entry.word.trim() === '') ? `${where}: заполните слово в каждой записи` : null;
}

function validateVocabMatching(section: { instruction: string; situations: unknown[]; answers: string[] }, where: string): string | null {
    if (section.instruction.trim() === '') {
        return `${where}: заполните инструкцию`;
    }
    if (section.situations.length === 0) {
        return `${where} — добавьте хотя бы одну ситуацию`;
    }
    if (section.answers.length !== section.situations.length) {
        return `${where}: по ответу на каждую ситуацию`;
    }
    return null;
}

function validateGapText(
    section: {
        textInstruction: string;
        paragraphs: string[];
        gaps: { id: string; kind: string; answers: string[] }[];
    },
    where: string,
    hasWordBankBefore: boolean,
): string | null {
    if (section.textInstruction.trim() === '') {
        return `${where}: заполните инструкцию к тексту`;
    }
    if (section.paragraphs.some((paragraph) => paragraph.trim() === '')) {
        return `${where}: абзацы не должны быть пустыми`;
    }
    if (section.gaps.length === 0) {
        return `${where} — добавьте хотя бы один пропуск`;
    }
    const gapIds = new Set<string>();
    let hasLexicalGap = false;
    for (const gap of section.gaps) {
        if (gap.id.trim() === '') {
            return `${where}: у каждого пропуска должен быть id`;
        }
        if (gapIds.has(gap.id)) {
            return `${where}: дублирующийся id пропуска «${gap.id}»`;
        }
        gapIds.add(gap.id);
        if (gap.kind !== 'VERB' && gap.kind !== 'BANK') {
            return `${where}: тип пропуска должен быть VERB или BANK`;
        }
        if (gap.kind === 'BANK') {
            hasLexicalGap = true;
        }
        if (gap.answers.length === 0 || gap.answers.some((answer) => answer.trim() === '')) {
            return `${where}: заполните ответы пропуска «${gap.id}»`;
        }
        if (gap.answers.some((answer) => answer.length > MAX_ANSWER_LENGTH)) {
            return `${where}: ответ пропуска «${gap.id}» длиннее ${MAX_ANSWER_LENGTH} символов`;
        }
    }
    if (hasLexicalGap && !hasWordBankBefore) {
        return `${where}: перед текстом с лексическими пропусками (BANK) нужна секция «Банк слов»`;
    }
    const markerIds = new Set<string>();
    for (const paragraph of section.paragraphs) {
        for (const match of paragraph.matchAll(GAP_MARKER_PATTERN)) {
            markerIds.add(match[1].split('|', 2)[0].trim());
        }
    }
    if (markerIds.size === 0) {
        return `${where}: в тексте нет ни одного маркера пропуска {[id]}`;
    }
    for (const markerId of markerIds) {
        if (!gapIds.has(markerId)) {
            return `${where}: маркер «${markerId}» не описан в списке пропусков`;
        }
    }
    for (const gapId of gapIds) {
        if (!markerIds.has(gapId)) {
            return `${where}: пропуск «${gapId}» не использован в тексте`;
        }
    }
    return null;
}

function validateTrueFalse(
    section: {
        instruction: string;
        statements: { id: string; text: string }[];
        answers: Record<string, { isTrue: boolean }>,
    },
    where: string,
): string | null {
    if (section.instruction.trim() === '') {
        return `${where}: заполните инструкцию`;
    }
    if (section.statements.length === 0) {
        return `${where} — добавьте хотя бы одно утверждение`;
    }
    for (const statement of section.statements) {
        if (statement.text.trim() === '') {
            return `${where}: заполните текст каждого утверждения`;
        }
    }
    if (Object.keys(section.answers).length !== section.statements.length) {
        return `${where}: по ответу на каждое утверждение`;
    }
    for (const statement of section.statements) {
        if (!(statement.id in section.answers)) {
            return `${where}: нет ответа для утверждения «${statement.id}»`;
        }
    }
    return null;
}

function validateSpeakingTask(
    section: { instruction: string; steps: { label: string; text: string }[] },
    where: string,
): string | null {
    if (section.instruction.trim() === '') {
        return `${where}: заполните инструкцию`;
    }
    if (section.steps.length === 0) {
        return `${where} — добавьте хотя бы один шаг`;
    }
    return section.steps.some((step) => step.label.trim() === '' || step.text.trim() === '')
        ? `${where}: заполните название и текст каждого шага`
        : null;
}

function validateTensesTable(section: LessonTensesTableSection, where: string): string | null {
    const cellKeys = new Set<string>();
    let hasDroppable = false;
    for (const cell of section.cells) {
        const key = `${cell.axis}/${cell.aspect}`;
        if (!TENSE_AXES.has(cell.axis) || !TENSE_ASPECTS.has(cell.aspect)) {
            return `${where}: некорректная ячейка ${key}`;
        }
        if (cellKeys.has(key)) {
            return `${where}: дублирующаяся ячейка ${key}`;
        }
        cellKeys.add(key);
        if (cell.droppable) {
            hasDroppable = true;
        }
    }
    if (cellKeys.size !== TENSE_AXES.size * TENSE_ASPECTS.size) {
        return `${where}: сетка должна содержать ровно 12 ячеек`;
    }
    if (!hasDroppable) {
        return `${where}: хотя бы одна ячейка должна принимать ответы`;
    }
    if (section.sentences.length === 0) {
        return `${where} — добавьте хотя бы одно предложение`;
    }
    if (section.sentences.some((sentence) => sentence.text.trim() === '')) {
        return `${where}: заполните текст каждого предложения`;
    }
    const sentenceIds = new Set(section.sentences.map((sentence) => sentence.id));
    if (Object.keys(section.answers).length !== section.sentences.length) {
        return `${where}: по ответу на каждое предложение`;
    }
    for (const [sentenceId, answer] of Object.entries(section.answers)) {
        if (!sentenceIds.has(sentenceId)) {
            return `${where}: ответ ссылается на неизвестное предложение «${sentenceId}»`;
        }
        const key = `${answer.axis}/${answer.aspect}`;
        const cell = section.cells.find((item) => `${item.axis}/${item.aspect}` === key);
        if (!cell || !cell.droppable) {
            return `${where}: ячейка ${key} не принимает ответы`;
        }
    }
    return null;
}
