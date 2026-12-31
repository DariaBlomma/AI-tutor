import { useCallback, useState } from 'react';
import { BasePlusButtonLink } from '@/shared/ui-kit/BasePlusButtonLink/BasePlusButtonLink.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { BaseSelectMulti } from '@/shared/ui-kit/BaseSelectMulti/BaseSelectMulti.tsx';
import { TaskCourseSelectMulti } from '@/task/ui/widgets/TaskCourseSelectMulti/TaskCourseSelectMulti.tsx';
import { EXAM_TYPE_OPTIONS, TASK_SOURCE_OPTIONS } from '@/task/types';
import { CEFR_LEVEL_OPTIONS } from '@/shared/data';
import { buildMechanicFilterOptions } from '@/task/utils';
import type { TaskMechanic, TasksBankFiltersProps } from '@/task/types';
import type { CefrLevel } from '@/shared/data';
// todo: refactor to use its own styles or a common layout
import styles from './TasksBankFilters.module.scss';

const MAX_LEVELS = 2;

export function TasksBankFilters({
    grammarTypes,
    topicsForFilter,
    grammarTypeId,
    mechanic,
    levels,
    examType,
    examMechanicId,
    examMechanics,
    examMechanicsLoading,
    examMechanicsError,
    topicId,
    courseIdsFilter,
    includeMixed,
    source,
    courseOptions,
    teacherCoursesLoading,
    onCreateCourse,
    onChangeGrammarType,
    changeMechanic,
    changeLevels,
    changeExamType,
    changeExamMechanic,
    changeTopic,
    changeCourseIds,
    changeIncludeMixed,
    changeSource,
    studentOptions,
    excludeStudentId,
    studentFilterDisabled,
    studentFilterPlaceholder,
    changeStudent,
    onClearAll,
    manageGrammarTypesTo,
    manageTopicsTo,
}: TasksBankFiltersProps) {
    const [levelError, setLevelError] = useState<string | null>(null);

    const handleLevelsChange = useCallback(
        (selected: CefrLevel[]) => {
            if (selected.length > MAX_LEVELS) {
                // Оставляем выбранными максимум MAX_LEVELS, показываем ошибку
                const trimmed = selected.slice(0, MAX_LEVELS);
                setLevelError(`Максимум ${MAX_LEVELS} уровня`);
                changeLevels(trimmed);
                return;
            }
            setLevelError(null);
            changeLevels(selected);
        },
        [changeLevels],
    );

    // Механика фильтра: при выбранном экзамене — его механики (как в форме создания),
    // для обычных заданий — статический список механик задания.
    const isExam = examType != null;
    const mechanicOptions = buildMechanicFilterOptions(examType, examMechanics);

    return (
        <div className={styles.filtersContent}>
            {onClearAll && (
                <button type="button" className={styles.clearAllBtn} onClick={onClearAll}>
                    Сбросить всё
                </button>
            )}

            {/* Фильтр «Не выполнено учеником»: список учеников и состояние — в useTasksBankPage. */}
            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Не выполнено учеником</div>
                <BaseSelectSingle
                    options={studentOptions}
                    value={excludeStudentId != null ? String(excludeStudentId) : ''}
                    onChange={changeStudent}
                    placeholder={studentFilterPlaceholder}
                    isDisabled={studentFilterDisabled}
                    isSearchable
                    ariaLabel="Фильтр: не выполнено учеником"
                />
            </div>

            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Грамматические типы</div>
                <div className={styles.filterRow}>
                    <BaseSelectSingle
                        options={[
                            { value: '', label: 'Все типы' },
                            ...grammarTypes.map((g) => ({ value: String(g.id), label: g.name })),
                        ]}
                        value={grammarTypeId != null ? String(grammarTypeId) : ''}
                        onChange={(v) => onChangeGrammarType(v ? Number(v) : null)}
                        placeholder="Все типы"
                        isClearable
                    />
                    {manageGrammarTypesTo && (
                        <BasePlusButtonLink to={manageGrammarTypesTo} ariaLabel="Управление справочником" />
                    )}
                </div>
            </div>

            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Лексические темы</div>
                <div className={styles.filterRow}>
                    <BaseSelectSingle
                        options={[
                            { value: '', label: 'Все темы' },
                            ...topicsForFilter.map((t) => ({ value: String(t.id), label: t.name })),
                        ]}
                        value={topicId != null ? String(topicId) : ''}
                        onChange={(v) => changeTopic(v ? Number(v) : null)}
                        placeholder="Все темы"
                        isClearable
                    />
                    {manageTopicsTo && (
                        <BasePlusButtonLink to={manageTopicsTo} ariaLabel="Управление справочником" />
                    )}
                </div>
            </div>

            {/* Экзамен — выше механики: список механик фильтра зависит от выбранного экзамена. */}
            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Экзамен</div>
                <BaseSelectSingle
                    options={[
                        { value: '', label: 'Все экзамены' },
                        ...EXAM_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
                    ]}
                    value={examType ?? ''}
                    onChange={(v) => changeExamType(v || null)}
                    placeholder="Все экзамены"
                    isClearable
                />
            </div>

            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Механика задания</div>
                <BaseSelectSingle
                    options={[{ value: '', label: 'Все' }, ...mechanicOptions]}
                    value={isExam && examMechanicId != null ? String(examMechanicId) : mechanic ?? ''}
                    onChange={(v) => {
                        if (isExam) {
                            changeExamMechanic(v ? Number(v) : null);
                        } else {
                            changeMechanic((v || null) as TaskMechanic | null);
                        }
                    }}
                    placeholder={isExam && examMechanicsLoading ? 'Загрузка…' : 'Все'}
                    isDisabled={isExam && examMechanicsLoading}
                    isClearable
                    ariaLabel="Фильтр: механика задания"
                />
                {isExam && examMechanicsError && <div className={styles.filterError}>{examMechanicsError}</div>}
                {isExam && !examMechanicsLoading && !examMechanicsError && !examMechanics.length && (
                    <div className={styles.filterError}>Для выбранного экзамена нет активных механик.</div>
                )}
            </div>

            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Источник</div>
                <BaseSelectSingle
                    options={[
                        { value: '', label: 'Все источники' },
                        ...TASK_SOURCE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
                    ]}
                    value={source ?? ''}
                    onChange={(v) => changeSource(v || null)}
                    placeholder="Все источники"
                    isClearable
                    ariaLabel="Фильтр: источник задания"
                />
            </div>

            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Уровень языка</div>
                <BaseSelectMulti
                    options={CEFR_LEVEL_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                    value={levels}
                    onChange={handleLevelsChange}
                    placeholder="Все уровни"
                    isClearable
                    error={levelError ?? undefined}
                />
            </div>

            <div className={styles.filterBlock}>
                <div className={styles.filterLabel}>Курсы</div>
                <TaskCourseSelectMulti
                    options={courseOptions}
                    value={courseIdsFilter}
                    onChange={changeCourseIds}
                    placeholder="Все курсы"
                    isDisabled={teacherCoursesLoading}
                    ariaLabel="Фильтр по курсам"
                    onCreateCourse={onCreateCourse}
                />
            </div>

            <label className={styles.mixedToggle}>
                <input type="checkbox" checked={includeMixed} onChange={(e) => changeIncludeMixed(e.target.checked)} />
                <span>Включать смешанные задания</span>
            </label>
        </div>
    );
}
