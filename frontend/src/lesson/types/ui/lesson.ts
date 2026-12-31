// Пропсы UI модуля lesson (статичные страницы уроков). DTO урока (LessonMeta) —
// в types/models; тип курса с уроками — у владельца, в '@/course/types'.

import type { ReactNode } from 'react';

import type { LessonMeta } from '../models/lesson';

/** Пропсы строки урока на странице курса. */
export interface LessonLessonItemProps {
    lesson: LessonMeta;
}

/** Пропсы страницы-заглушки урока, для которого вьюха ещё не готова. */
export interface LessonPlaceholderViewProps {
    lesson: LessonMeta;
    /** Курс урока — по нему определяется список учеников в форме словарика. */
    courseId: number;
}

/** Пропсы оболочки страницы урока. */
export interface LessonLayoutProps {
    title: string;
    /** Новогоднее оформление: падающие снежинки и сине-голубые тона.
     *  Пока ставится вьюхой вручную и ни от чего не зависит. */
    isFestive?: boolean;
    children: ReactNode;
}

/** Пропсы секции контента урока: заголовок необязателен (не задан — не выводится). */
export interface LessonSectionProps {
    title?: string;
    children: ReactNode;
}

/** Пропсы ряда карточек заданий банка в уроке. */
export interface LessonTaskCardsProps {
    /** Id заданий банка для текущего окружения. */
    taskIds: number[];
    /** Слаг урока — карточка ученика передаёт его в ?from= для возврата «к уроку». */
    lessonId: string;
}

/** Пропсы вьюхи урока 1 «Все времена» (хардкод-вёрстка, слаг — мост к вьюхе). */
export interface LessonAllTensesViewProps {
    lesson: LessonMeta;
    /** Курс урока — по нему определяется список учеников в форме словарика. */
    courseId: number;
}

/** Пропсы вьюхи урока «Tradition vs Relaxation». */
export interface LessonTraditionVsRelaxationViewProps {
    lesson: LessonMeta;
    /** Курс урока — по нему определяется список учеников в форме словарика. */
    courseId: number;
}

/** Пропсы вьюхи урока «Svyatki and Kolyadki» (курс ЕГЭ). */
export interface LessonSvyatkiKolyadkiViewProps {
    lesson: LessonMeta;
    /** Курс урока — по нему определяется список учеников в форме словарика. */
    courseId: number;
}

/** Блок «Вопросы для обсуждения» урока: основной вопрос и Follow-up. */
export interface SpeakingQuestionGroup {
    id: string;
    question: string;
    /** Follow-up не обязателен: Warm-up урока «Tradition vs Relaxation» идёт без него. */
    followUp?: string;
}

/** Пропсы переиспользуемого блока вопросов для обсуждения (стили общие для уроков). */
export interface LessonSpeakingBlockProps {
    /** Необязательный заголовок блока (например, «Speaking»). */
    title?: string;
    questions: SpeakingQuestionGroup[];
}

/** Пропсы ряда теории урока (схемы Present Simple и To be в один ряд). */
export interface LessonTheoryRowProps {
    children: ReactNode;
}

/** Пропсы картинки урока. */
export interface LessonImageProps {
    src: string;
    alt: string;
}

/** Запись банка слов урока: слово, транскрипция и перевод. */
export interface LessonVocabBankEntry {
    id: string;
    word: string;
    transcription: string;
    translation: string;
}

/** Пропсы банка слов урока (список для чтения, не инпуты). */
export interface LessonVocabBankProps {
    /** Необязательный заголовок блока (например, «Word Bank» внутри секции PreListening). */
    title?: string;
    instruction: string;
    entries: LessonVocabBankEntry[];
    /** Закрепление сверху экрана (position: sticky) до конца родительского блока —
     *  объём закрепления задаёт вёрстка обёрткой (какие секции обёртка вмещает). */
    isPinned?: boolean;
}

/** Ситуация упражнения «Concept Check: Match the Situation». */
export interface ConceptCheckSituation {
    id: string;
    /** Метка ситуации («Situation 1») — рендерится жирным перед текстом. */
    label: string;
    text: string;
    /** Вопрос к ситуации: какое слово из банка её описывает. */
    question: string;
}

/** Пропсы упражнения «Concept Check: Match the Situation». */
export interface LessonConceptCheckProps {
    /** Необязательный заголовок блока (внутри секции PreListening). */
    title?: string;
    instruction: string;
    situations: ConceptCheckSituation[];
    /** Ответы учителю — рендерятся скрытым блоком (display: none), видны только через devtools. */
    answers: string[];
}

/** Пропсы кнопки назначения всех заданий урока. */
export interface LessonAssignButtonProps {
    /** Id заданий банка для текущего окружения. */
    taskIds: number[];
}

/** Утверждение упражнения Listening (True/False). */
export interface ListeningStatement {
    id: string;
    text: string;
}

/** Ответ к утверждению: колонка True или False; пояснение к False — только для
 *  валидации, в интерфейс не выводится (как ответы урока 1). */
export interface ListeningAnswer {
    isTrue: boolean;
    explanation?: string;
}

/** Пропсы упражнения «распредели утверждения по колонкам True/False». */
export interface LessonTrueFalseExerciseProps {
    instruction: string;
    statements: ListeningStatement[];
    answers: Record<string, ListeningAnswer>;
}

/** Пропсы аудио-блока Listening: плеер и расшифровка аудиозаписи под кнопкой. */
export interface LessonListeningAudioProps {
    src: string;
    transcript: string[];
}

/** Шаг финального Speaking: название шага, задание и слова-подсказки из банка. */
export interface SpeakingTaskStep {
    id: string;
    label: string;
    text: string;
    hintWords: string[];
}

/** Пропсы финального Speaking-задания урока (инструкция + шаги с подсказками). */
export interface LessonSpeakingTaskProps {
    instruction: string;
    steps: SpeakingTaskStep[];
}
