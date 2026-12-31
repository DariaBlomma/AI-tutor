import { BaseSegmentedControl } from '@/shared/ui-kit/BaseSegmentedControl/BaseSegmentedControl.tsx';
import { BaseFilterField } from '@/shared/ui-kit/BaseFilterField/BaseFilterField.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { idToSelectValue, selectValueToId } from '@/shared/utils';
import { useDictionaryCourseOptions } from '@/dictionary/hooks';
import { DictionaryCourseField } from '@/dictionary/ui/base/DictionaryCourseField/DictionaryCourseField.tsx';
import type { DictionaryFiltersProps } from '@/dictionary/types';
import {
    toScopeFilter,
    VOCABULARY_SCOPE_FILTER_ALL,
    VOCABULARY_SCOPE_FILTER_OPTIONS,
} from '@/dictionary/utils';
import { useStudentSelectOptions } from '@/teacher/hooks';

import styles from './DictionaryFilters.module.scss';

// Фильтры списка словарей в одну горизонталь: переключатель «Все / Общие / Индивидуальные»
// и селекты курса и ученика. Значения приходят из URL (useDictionaryListFilters) и пишутся
// туда же через onChange. Опции курса — общий каталог (каталог видят все учителя, как и общие
// словари), ученики — свои.
export function DictionaryFilters({ filters, onChange }: DictionaryFiltersProps) {
    const { options: courseOptions } = useDictionaryCourseOptions();
    const { options: studentOptions } = useStudentSelectOptions();

    return (
        <div className={styles.filters}>
            <BaseSegmentedControl
                ariaLabel="Охват словарей"
                options={VOCABULARY_SCOPE_FILTER_OPTIONS}
                value={filters.scope ?? VOCABULARY_SCOPE_FILTER_ALL}
                onChange={(scope) => onChange({ scope: toScopeFilter(scope) })}
            />
            <DictionaryCourseField
                options={courseOptions}
                value={filters.courseId}
                onChange={(courseId) => onChange({ courseId })}
            />
            <BaseFilterField label="Ученик:">
                <BaseSelectSingle
                    ariaLabel="Ученик"
                    options={studentOptions}
                    value={idToSelectValue(filters.studentId)}
                    onChange={(studentId) => onChange({ studentId: selectValueToId(studentId) })}
                    placeholder="Все ученики"
                    isSearchable
                />
            </BaseFilterField>
        </div>
    );
}
