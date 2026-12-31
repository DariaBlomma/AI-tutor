import { BaseInputText } from '@/shared/ui-kit/BaseInputText/BaseInputText.tsx';
import { BaseSegmentedControl } from '@/shared/ui-kit/BaseSegmentedControl/BaseSegmentedControl.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel.tsx';
import { useCourseCatalog } from '@/course/hooks';
import { VocabularyScope } from '@/dictionary/types';
import type { DictionaryInfoFieldsProps } from '@/dictionary/types';
import { DICTIONARY_TITLE_MAX_LENGTH, VOCABULARY_MODE_OPTIONS, VOCABULARY_SCOPE_FORM_OPTIONS } from '@/dictionary/utils';
import { useDictionaryCourseOptions, useDictionaryCourseStudents } from '@/dictionary/hooks';

import styles from './DictionaryInfoFields.module.scss';

/** Подсказка под переключателем типа — чем отличаются общий и индивидуальный словарь. */
const SCOPE_HINTS: Record<VocabularyScope, string> = {
    [VocabularyScope.SHARED]: 'Для всех учеников курса: назначается любым ученикам и переиспользуется.',
    [VocabularyScope.INDIVIDUAL]: 'Для одного конкретного ученика, виден только вам.',
};

// «Основная информация» формы словаря: название, тип, вид и блок курс / урок / ученики.
// Опции курса и урока — из общего каталога, ученики — только из выбранного курса: назначить
// словарь можно только ученику, состоящему в курсе (то же проверяет бэк). Значения меняются
// через onChange.
export function DictionaryInfoFields({ state, errors, onChange }: DictionaryInfoFieldsProps) {
    const { options: courseOptions } = useDictionaryCourseOptions();
    const { options: studentOptions } = useDictionaryCourseStudents(state.courseId);
    const isIndividual = state.scope === VocabularyScope.INDIVIDUAL;

    // Уроки — только выбранного курса; без курса урок недоступен.
    const lessons = useCourseCatalog().courses.find((course) => String(course.id) === state.courseId)?.lessons ?? [];
    const lessonOptions = lessons.map((lesson) => ({ value: String(lesson.id), label: lesson.title }));

    const handleCourseChange = (courseId: string) => onChange({ courseId, lessonId: '', studentIds: [] });
    const handleScopeChange = (scope: VocabularyScope) => onChange({
        scope,
        // Индивидуальному нужен один ученик — из ранее выбранных остаётся первый.
        studentIds: scope === VocabularyScope.INDIVIDUAL ? state.studentIds.slice(0, 1) : state.studentIds,
    });
    const handleStudentChange = (studentId: string) => onChange({ studentIds: studentId === '' ? [] : [studentId] });

    return (
        <div className={styles.fields}>
            <BaseInputText
                label="Название словаря"
                isRequired
                value={state.title}
                onChange={(e) => onChange({ title: e.target.value })}
                error={errors.title}
                maxLength={DICTIONARY_TITLE_MAX_LENGTH}
                placeholder="Unit 5 - Food & Drinks"
            />
            <div className={styles.field}>
                <FormFieldLabel label="Тип словаря" isRequired />
                <BaseSegmentedControl
                    ariaLabel="Тип словаря"
                    options={VOCABULARY_SCOPE_FORM_OPTIONS}
                    value={state.scope}
                    onChange={handleScopeChange}
                />
                <p className={styles.hint}>{SCOPE_HINTS[state.scope]}</p>
            </div>
            <div className={styles.select}>
                <BaseSelectSingle
                    label="Вид словаря"
                    isRequired
                    ariaLabel="Вид словаря"
                    options={VOCABULARY_MODE_OPTIONS}
                    value={state.mode}
                    onChange={(mode) => onChange({ mode })}
                />
            </div>
            <div className={styles.place}>
                <div className={styles.select}>
                    <BaseSelectSingle
                        label="Курс"
                        isRequired
                        ariaLabel="Курс"
                        options={courseOptions}
                        value={state.courseId}
                        onChange={handleCourseChange}
                        placeholder="Выберите курс"
                    />
                    {errors.courseId && <p className={styles.error}>{errors.courseId}</p>}
                </div>
                <BaseSelectSingle
                    label="Урок (опционально)"
                    ariaLabel="Урок"
                    options={lessonOptions}
                    value={state.lessonId}
                    onChange={(lessonId) => onChange({ lessonId })}
                    placeholder={state.courseId === '' ? 'Сначала выберите курс' : 'Без привязки к уроку'}
                    isDisabled={state.courseId === ''}
                />
                {isIndividual ? (
                    <BaseSelectSingle
                        label="Ученик"
                        isRequired
                        ariaLabel="Ученик"
                        options={studentOptions}
                        value={state.studentIds[0] ?? ''}
                        onChange={handleStudentChange}
                        placeholder={state.courseId === '' ? 'Сначала выберите курс' : 'Выберите ученика'}
                        isSearchable
                        isDisabled={state.courseId === ''}
                    />
                ) : (
                    <BaseSelectMulti
                        label="Ученики (опционально)"
                        ariaLabel="Ученики"
                        options={studentOptions}
                        value={state.studentIds}
                        onChange={(studentIds) => onChange({ studentIds })}
                        placeholder={state.courseId === '' ? 'Сначала выберите курс' : 'Выбрать учеников...'}
                        isDisabled={state.courseId === ''}
                    />
                )}
                {errors.students && <p className={styles.error}>{errors.students}</p>}
            </div>
        </div>
    );
}
