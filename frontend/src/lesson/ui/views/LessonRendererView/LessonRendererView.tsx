import { AuthService } from '@/auth/services/AuthService.ts';
import { GrammarGapTextExercise } from '@/grammar/ui/widgets/GrammarGapTextExercise/GrammarGapTextExercise.tsx';
import { GrammarTensesTableExercise } from '@/grammar/ui/widgets/GrammarTensesTableExercise/GrammarTensesTableExercise.tsx';
import { DictionaryVocabularyForm } from '@/dictionary/ui/widgets/DictionaryVocabularyForm/DictionaryVocabularyForm.tsx';
import { LessonLayout } from '@/lesson/ui/layouts/LessonLayout/LessonLayout.tsx';
import { LessonSection } from '@/lesson/ui/base/LessonSection/LessonSection.tsx';
import { LessonSpeakingBlock } from '@/lesson/ui/base/LessonSpeakingBlock/LessonSpeakingBlock.tsx';
import { LessonVocabBank } from '@/lesson/ui/base/LessonVocabBank/LessonVocabBank.tsx';
import { LessonConceptCheck } from '@/lesson/ui/base/LessonConceptCheck/LessonConceptCheck.tsx';
import { LessonImage } from '@/lesson/ui/base/LessonImage/LessonImage.tsx';
import { LessonListeningAudio } from '@/lesson/ui/base/LessonListeningAudio/LessonListeningAudio.tsx';
import { LessonTheoryBlock } from '@/lesson/ui/base/LessonTheoryBlock/LessonTheoryBlock.tsx';
import { LessonSpeakingTask } from '@/lesson/ui/base/LessonSpeakingTask/LessonSpeakingTask.tsx';
import { LessonTrueFalseExercise } from '@/lesson/ui/widgets/LessonTrueFalseExercise/LessonTrueFalseExercise.tsx';
import { LessonTaskCards } from '@/lesson/ui/widgets/LessonTaskCards/LessonTaskCards.tsx';
import { LessonAssignButton } from '@/lesson/ui/widgets/LessonAssignButton/LessonAssignButton.tsx';
import {
    DEFAULT_SECTION_TITLES,
    findPrecedingWordBank,
    resolveTensesTableHighlight,
} from '@/lesson/utils/lesson-content-utils';
import { sectionTitle } from '@/lesson/utils/lesson-content-render';
import {
    toConceptCheckSituations,
    toDroppableCells,
    toGapBankEntries,
    toListeningAnswers,
    toSpeakingQuestionGroups,
    toSpeakingSteps,
    toVocabBankEntries,
} from '@/lesson/utils/lesson-content-render';
import { toImageUrl } from '@/shared/utils';
import { LessonSectionType, LessonStyle } from '@/lesson/types';
import { TOPIC_THEORY } from '@/grammar/data';
import type { LessonRendererViewProps } from '@/lesson/types';

import styles from './LessonRendererView.module.scss';

// Рендерер урока по контенту из БД (lessons.content): замена хардкод-вьюх после пересборки
// уроков в конструкторе. Секции маппятся на готовые компоненты модулей lesson/grammar;
// банк слов действует на следующий за ним gap-текст (findPrecedingWordBank).
// Форма словарика — в конце любого урока (правило статичных уроков).
export function LessonRendererView({ lesson, content }: LessonRendererViewProps) {
    const isTeacher = AuthService.hasTeacherAccess();

    return (
        <LessonLayout title={lesson.title} isFestive={lesson.style === LessonStyle.NEW_YEAR}>
            {content.sections.map((section, index) => {
                const title = sectionTitle(section, DEFAULT_SECTION_TITLES);
                // Банк слов действует на следующий за ним gap-текст (порядок секций).
                const precedingBank = section.type === LessonSectionType.GAP_TEXT
                    ? findPrecedingWordBank(content.sections, index)
                    : null;
                switch (section.type) {
                    case LessonSectionType.WARM_UP:
                    case LessonSectionType.OPEN_QUESTIONS:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonSpeakingBlock questions={toSpeakingQuestionGroups(section.questions)} />
                            </LessonSection>
                        );
                    case LessonSectionType.WORD_BANK:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonVocabBank
                                    instruction={section.instruction}
                                    entries={toVocabBankEntries(section)}
                                    isPinned={section.isPinned}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.VOCAB_MATCHING:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonConceptCheck
                                    instruction={section.instruction}
                                    situations={toConceptCheckSituations(section.situations)}
                                    answers={section.answers}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.GAP_TEXT:
                        return (
                            <LessonSection key={index} title={title}>
                                <GrammarGapTextExercise
                                    content={{
                                        bankInstruction: section.bankInstruction,
                                        textInstruction: section.textInstruction,
                                        paragraphs: section.paragraphs,
                                    }}
                                    gaps={section.gaps}
                                    bank={precedingBank ? toGapBankEntries(precedingBank) : undefined}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.ILLUSTRATION:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonImage src={toImageUrl(section.imageUrl)} alt={section.caption ?? title} />
                                {section.caption && <p className={styles.caption}>{section.caption}</p>}
                            </LessonSection>
                        );
                    case LessonSectionType.AUDIO:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonListeningAudio
                                    src={section.audioUrl}
                                    transcript={section.transcript ?? []}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.TRUE_FALSE:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonTrueFalseExercise
                                    instruction={section.instruction}
                                    statements={section.statements}
                                    answers={toListeningAnswers(section.answers)}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.SPEAKING_TASK:
                        return (
                            <LessonSection key={index} title={title}>
                                <LessonSpeakingTask
                                    instruction={section.instruction}
                                    steps={toSpeakingSteps(section.steps)}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.THEORY:
                        return (
                            <LessonSection key={index} title={title}>
                                {section.items.map((item) => ('staticTopicId' in item ? (
                                    (() => {
                                        const StaticTheory = TOPIC_THEORY[item.staticTopicId];
                                        return StaticTheory ? <StaticTheory key={item.staticTopicId} /> : null;
                                    })()
                                ) : (
                                    <LessonTheoryBlock
                                        key={item.theoryId}
                                        imageUrls={item.theoryImages}
                                        paragraphs={item.theoryText.split('\n')}
                                    />
                                )))}
                            </LessonSection>
                        );
                    case LessonSectionType.TENSES_TABLE:
                        return (
                            <LessonSection key={index} title={title}>
                                <GrammarTensesTableExercise
                                    sentences={section.sentences}
                                    answers={section.answers}
                                    instruction={section.instruction}
                                    highlight={resolveTensesTableHighlight(section.cells)}
                                    dropCells={toDroppableCells(section.cells)}
                                />
                            </LessonSection>
                        );
                    case LessonSectionType.TASKS:
                        return (
                            <LessonSection key={index} title={title}>
                                {isTeacher && <LessonAssignButton taskIds={section.taskIds} />}
                                <LessonTaskCards taskIds={section.taskIds} lessonId={lesson.slug} />
                            </LessonSection>
                        );
                    default:
                        return null;
                }
            })}
            <DictionaryVocabularyForm lessonId={lesson.id} />
        </LessonLayout>
    );
}
