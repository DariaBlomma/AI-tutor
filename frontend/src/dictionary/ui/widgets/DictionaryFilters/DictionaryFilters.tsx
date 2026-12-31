import { useMemo } from 'react';

import { BaseSegmentedControl } from '@/shared/ui-kit/BaseSegmentedControl/BaseSegmentedControl.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { idToSelectValue, selectValueToId, studentDisplayName } from '@/shared/utils';
import { useCourseCatalog } from '@/course/hooks';
import { useTeacherStudents } from '@/teacher/hooks';
import type { DictionaryFiltersProps } from '@/dictionary/types';
import {
    toScopeFilter,
    VOCABULARY_SCOPE_FILTER_ALL,
    VOCABULARY_SCOPE_FILTER_OPTIONS,
} from '@/dictionary/utils';

import styles from './DictionaryFilters.module.scss';

// Фильтры списка словарей в одну горизонталь: переключатель «Все / Общие / Индивидуальные»
// и селекты курса и ученика. Значения приходят из URL (useDictionaryListFilters) и пишутся
// туда же через onChange. Опции курса — общий каталог (каталог видят все учителя, как и общие
// словари), ученики — свои.
export function DictionaryFilters({ filters, onChange }: DictionaryFiltersProps) {
    const { courses } = useCourseCatalog();
    const { students } = useTeacherStudents();

    const courseOptions = useMemo(
        () => courses.map((course) => ({ value: String(course.id), label: course.name })),
        [courses],
    );
    const studentOptions = useMemo(
        () => students.map((student) => ({ value: String(student.id), label: studentDisplayName(student) })),
        [students],
    );

    return (
        <div className={styles.filters}>
            <BaseSegmentedControl
                ariaLabel="Охват словарей"
                options={VOCABULARY_SCOPE_FILTER_OPTIONS}
                value={filters.scope ?? VOCABULARY_SCOPE_FILTER_ALL}
                onChange={(scope) => onChange({ scope: toScopeFilter(scope) })}
            />
            <div className={styles.field}>
                <span className={styles.label}>Курс:</span>
                <BaseSelectSingle
                    ariaLabel="Курс"
                    options={courseOptions}
                    className={styles.select}
                    value={idToSelectValue(filters.courseId)}
                    onChange={(courseId) => onChange({ courseId: selectValueToId(courseId) })}
                    placeholder="Все курсы"
                />
            </div>
            <div className={styles.field}>
                <span className={styles.label}>Ученик:</span>
                <BaseSelectSingle
                    ariaLabel="Ученик"
                    options={studentOptions}
                    className={styles.select}
                    value={idToSelectValue(filters.studentId)}
                    onChange={(studentId) => onChange({ studentId: selectValueToId(studentId) })}
                    placeholder="Все ученики"
                    isSearchable
                />
            </div>
        </div>
    );
}
