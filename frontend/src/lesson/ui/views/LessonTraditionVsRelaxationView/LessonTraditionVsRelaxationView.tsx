import { GrammarPresentSimpleTheory } from '@/grammar/ui/base/GrammarPresentSimpleTheory/GrammarPresentSimpleTheory.tsx';
import { GrammarToBeTheory } from '@/grammar/ui/base/GrammarToBeTheory/GrammarToBeTheory.tsx';
import { DictionaryVocabularyForm } from '@/dictionary/ui/widgets/DictionaryVocabularyForm/DictionaryVocabularyForm.tsx';
import {
    LESSON_2_CONCEPT_CHECK_ANSWERS,
    LESSON_2_CONCEPT_CHECK_INSTRUCTION,
    LESSON_2_CONCEPT_CHECK_SITUATIONS,
    LESSON_2_LISTENING_ANSWERS,
    LESSON_2_LISTENING_INSTRUCTION,
    LESSON_2_LISTENING_STATEMENTS,
    LESSON_2_LISTENING_TRANSCRIPT,
    LESSON_2_OPEN_QUESTIONS,
    LESSON_2_SPEAKING_TASK_INSTRUCTION,
    LESSON_2_SPEAKING_TASK_STEPS,
    LESSON_2_WORD_BANK,
    LESSON_2_WORD_BANK_INSTRUCTION,
    LESSON_2_WARMUP_QUESTIONS,
} from '@/lesson/data';
import type { LessonTraditionVsRelaxationViewProps } from '@/lesson/types';
import { LessonConceptCheck } from '@/lesson/ui/base/LessonConceptCheck/LessonConceptCheck.tsx';
import { LessonListeningAudio } from '@/lesson/ui/base/LessonListeningAudio/LessonListeningAudio.tsx';
import { LessonSection } from '@/lesson/ui/base/LessonSection/LessonSection.tsx';
import { LessonSpeakingBlock } from '@/lesson/ui/base/LessonSpeakingBlock/LessonSpeakingBlock.tsx';
import { LessonSpeakingTask } from '@/lesson/ui/base/LessonSpeakingTask/LessonSpeakingTask.tsx';
import { LessonTheoryRow } from '@/lesson/ui/base/LessonTheoryRow/LessonTheoryRow.tsx';
import { LessonVocabBank } from '@/lesson/ui/base/LessonVocabBank/LessonVocabBank.tsx';
import { LessonTrueFalseExercise } from '@/lesson/ui/widgets/LessonTrueFalseExercise/LessonTrueFalseExercise.tsx';
import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';
import listeningAudio from '@/lesson/assets/New Year: Traditions or Relaxation.mp3';

import styles from './LessonTraditionVsRelaxationView.module.scss';

// Урок 2 курса «A2+ — B1»: Warm-up, грамматика Present Simple и To be (те же схемы, что
// в уроке 1), PreListening (банк слов + Concept Check), Listening (аудио, расшифровка под
// кнопкой, True/False с драг-энд-дропом, открытые вопросы) и финальный Speaking.
// Обёртка pinScope задаёт объём закрепления банка слов: sticky тянется до конца Listening.
export function LessonTraditionVsRelaxationView({ lesson, courseId }: LessonTraditionVsRelaxationViewProps) {
    return (
        // isFestive — новогоднее оформление; ставится вручную (все три урока новогодние).
        <LessonLayout title={lesson.title} isFestive>
            <LessonSection title="Warm-up">
                <LessonSpeakingBlock questions={LESSON_2_WARMUP_QUESTIONS} />
            </LessonSection>
            <LessonSection title="Part 1. Present Simple">
                <LessonTheoryRow>
                    <GrammarPresentSimpleTheory />
                    <GrammarToBeTheory />
                </LessonTheoryRow>
            </LessonSection>
            <LessonSection title="PreListening">
                {/* Объём закрепления банка: Listening — последний блок, где он закреплён. */}
                <div className={styles.pinScope}>
                    <LessonVocabBank
                        isPinned
                        title="Word Bank"
                        instruction={LESSON_2_WORD_BANK_INSTRUCTION}
                        entries={LESSON_2_WORD_BANK}
                    />
                    <LessonConceptCheck
                        title="Concept Check: Match the Situation"
                        instruction={LESSON_2_CONCEPT_CHECK_INSTRUCTION}
                        situations={LESSON_2_CONCEPT_CHECK_SITUATIONS}
                        answers={LESSON_2_CONCEPT_CHECK_ANSWERS}
                    />
                    <LessonSection title="Part 2. Listening">
                        {/* Пользовательский файл, имя с пробелами и двоеточием — не переименовывать. */}
                        <LessonListeningAudio src={listeningAudio} transcript={LESSON_2_LISTENING_TRANSCRIPT} />
                        <LessonTrueFalseExercise
                            instruction={LESSON_2_LISTENING_INSTRUCTION}
                            statements={LESSON_2_LISTENING_STATEMENTS}
                            answers={LESSON_2_LISTENING_ANSWERS}
                        />
                        {/* Открытые вопросы по аудио — в оформлении Speaking-блока. */}
                        <LessonSpeakingBlock title="Open-Ended Questions" questions={LESSON_2_OPEN_QUESTIONS} />
                    </LessonSection>
                </div>
            </LessonSection>
            <LessonSection title="Part 3. Speaking">
                <LessonSpeakingTask
                    instruction={LESSON_2_SPEAKING_TASK_INSTRUCTION}
                    steps={LESSON_2_SPEAKING_TASK_STEPS}
                />
            </LessonSection>
            {/* Форма словарика — всегда в конце урока (правило: остаётся на любом уроке). */}
            <DictionaryVocabularyForm lessonId={lesson.id} courseId={courseId} />
        </LessonLayout>
    );
}
