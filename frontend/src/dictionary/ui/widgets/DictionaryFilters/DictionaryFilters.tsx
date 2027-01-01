import { BaseFilterField } from '@/shared/ui-kit/BaseFilterField/BaseFilterField.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { idToSelectValue, selectValueToId } from '@/shared/utils';
import { useDictionaryCourseOptions } from '@/dictionary/hooks';
import { DictionaryCourseField } from '@/dictionary/ui/base/DictionaryCourseField/DictionaryCourseField.tsx';
import type { DictionaryFiltersProps } from '@/dictionary/types';
import {
    parseVocabularyModeSearchParam,
    toScopeFilter,
    VOCABULARY_MODE_OPTIONS,
    VOCABULARY_SCOPE_FILTER_OPTIONS,
} from '@/dictionary/utils';
import { useStudentSelectOptions } from '@/teacher/hooks';

import styles from './DictionaryFilters.module.scss';

// Фильтры списка словарей в одну горизонталь: охват (общие/индивидуальные), вид (новые слова/
// произношение) и селекты курса и ученика — подписи у каждого дропдауна, названия опций — как в
// базе. Пустое значение = «Все» (серый плейсхолдер). Значения приходят из URL
// (useDictionaryListFilters) и пишутся туда же через onChange. Опции курса — общий каталог
// (каталог видят все учителя, как и общие словари), ученики — свои.
export function DictionaryFilters({ filters, onChange }: DictionaryFiltersProps) {
    const { options: courseOptions } = useDictionaryCourseOptions();
    const { options: studentOptions } = useStudentSelectOptions();

    return (
        <div className={styles.filters}>
            <BaseFilterField label="Охват:">
                <BaseSelectSingle
                    ariaLabel="Охват словарей"
                    options={VOCABULARY_SCOPE_FILTER_OPTIONS}
                    value={filters.scope ?? ''}
                    onChange={(scope) => onChange({ scope: toScopeFilter(scope) })}
                    placeholder="Все"
                    isSearchable
                />
            </BaseFilterField>
            <BaseFilterField label="Вид:">
                {/* Опции типизированы enum'ом формы — селект фильтра работает со строками (пустая = «Все»). */}
                <BaseSelectSingle<string>
                    ariaLabel="Вид словаря"
                    options={VOCABULARY_MODE_OPTIONS}
                    value={filters.mode ?? ''}
                    onChange={(mode) => onChange({ mode: parseVocabularyModeSearchParam(mode) })}
                    placeholder="Все"
                    isSearchable
                />
            </BaseFilterField>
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
