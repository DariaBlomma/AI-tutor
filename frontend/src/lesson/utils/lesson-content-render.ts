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
import { sectionItemId } from '@/lesson/utils/lesson-content-utils';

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
