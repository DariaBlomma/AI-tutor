// Маппинг секций контента урока в пропсы готовых компонентов рендерера.
// Content-сущности без id получают id по позиции (sectionItemId) — компоненты ждут id.

import type {
    ConceptCheckSituation,
    ListeningAnswer,
    LessonVocabBankEntry,
    SpeakingQuestionGroup,
    SpeakingTaskStep,
} from '@/lesson/types';
import type { LessonQuestion, LessonSpeakingStep, LessonWordBankSection } from '@/lesson/types';
import type { TenseCellPosition, WordBankEntry } from '@/grammar/types';
import { LessonSectionType } from '@/lesson/types';
import { GRAMMAR_TOPICS } from '@/grammar/data';
import { sectionItemId } from '@/lesson/utils/lesson-content-utils';

/**
 * Статические темы (из кода фронта) для грамматического типа: матч по слагу имени типа
 * («All tenses» → all-tenses) или точному совпадению названия. Общая для вкладки
 * «Теория» и пикера THEORY-секции в конструкторе.
 */
export function staticTopicIdsForGrammarType(typeName: string): string[] {
    const normalized = typeName.trim().toLowerCase();
    const slug = normalized.replace(/\s+/g, '-');
    return GRAMMAR_TOPICS
        .filter((topic) => topic.id === slug || topic.title.trim().toLowerCase() === normalized)
        .map((topic) => topic.id);
}

/** Вопросы секции → пропсы LessonSpeakingBlock (id по позиции). */
export function toSpeakingQuestionGroups(questions: LessonQuestion[]): SpeakingQuestionGroup[] {
    return questions.map((item, index) => ({
        id: sectionItemId('q', index),
        question: item.question,
        followUp: item.followUp,
    }));
}

/** Записи банка слов → пропсы LessonVocabBank (пустые транскрипция/перевод — пустая строка). */
export function toVocabBankEntries(section: LessonWordBankSection): LessonVocabBankEntry[] {
    return section.entries.map((entry, index) => ({
        id: sectionItemId('w', index),
        word: entry.word,
        transcription: entry.transcription ?? '',
        translation: entry.translation ?? '',
    }));
}

/** Банк слов → пропсы GrammarGapTextExercise (WordBankEntry без транскрипции). */
export function toGapBankEntries(section: LessonWordBankSection): WordBankEntry[] {
    return section.entries.map((entry, index) => ({
        id: sectionItemId('w', index),
        word: entry.word,
        translation: entry.translation ?? '',
    }));
}

/** Ситуации Concept Check (Omit<'id'>) → пропсы LessonConceptCheck (id по позиции). */
export function toConceptCheckSituations(
    situations: { label: string; text: string; question: string }[],
): ConceptCheckSituation[] {
    return situations.map((situation, index) => ({
        id: sectionItemId('s', index),
        label: situation.label,
        text: situation.text,
        question: situation.question,
    }));
}

/** Ответы True/False контента → пропсы LessonTrueFalseExercise (без explanation). */
export function toListeningAnswers(
    answers: Record<string, { isTrue: boolean }>,
): Record<string, ListeningAnswer> {
    return Object.fromEntries(
        Object.entries(answers).map(([id, answer]) => [id, { isTrue: answer.isTrue }]),
    );
}

/** Шаги Speaking Task контента → пропсы LessonSpeakingTask (id по позиции). */
export function toSpeakingSteps(steps: LessonSpeakingStep[]): SpeakingTaskStep[] {
    return steps.map((step, index) => ({
        id: sectionItemId('st', index),
        label: step.label,
        text: step.text,
        hintWords: step.hintWords,
    }));
}

/** Drop-таргеты таблицы времён из флагов ячеек; none — undefined (превью поведения по осям). */
export function toDroppableCells(cells: { axis: string; aspect: string; droppable: boolean }[]): TenseCellPosition[] | undefined {
    const positions = cells
        .filter((cell) => cell.droppable)
        .map((cell) => ({ axis: cell.axis as TenseCellPosition['axis'], aspect: cell.aspect as TenseCellPosition['aspect'] }));
    return positions.length > 0 ? positions : undefined;
}

/** Заголовок секции: подпись из контента или дефолт по типу. */
export function sectionTitle(section: { type: LessonSectionType; title?: string }, fallbacks: Record<LessonSectionType, string>): string {
    return section.title?.trim() || fallbacks[section.type];
}
