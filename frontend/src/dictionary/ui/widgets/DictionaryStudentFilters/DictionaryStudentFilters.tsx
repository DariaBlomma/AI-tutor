import { BaseFilterField } from '@/shared/ui-kit/BaseFilterField/BaseFilterField.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { useDictionaryCourseOptions } from '@/dictionary/hooks';
import { DictionaryCourseField } from '@/dictionary/ui/base/DictionaryCourseField/DictionaryCourseField.tsx';
import type { DictionaryStudentFiltersProps } from '@/dictionary/types';
import {
    parseVocabularyModeSearchParam,
    toScopeFilter,
    VOCABULARY_MODE_OPTIONS,
    VOCABULARY_SCOPE_FILTER_OPTIONS,
} from '@/dictionary/utils';

import styles from './DictionaryStudentFilters.module.scss';

// Фильтры списка ученика в одну горизонталь: охват (общие/индивидуальные), вид (новые слова/
// произношение) и курс — подписи у каждого дропдауна, названия опций — как в базе. Пустое
// значение = «Все» (серый плейсхолдер). Значения приходят из URL (useStudentDictionaryListFilters)
// и пишутся туда же через onChange. Опции курса — из каталога (ученику доступны привязанные к нему курсы).
export function DictionaryStudentFilters({ filters, onChange }: DictionaryStudentFiltersProps) {
    const { options } = useDictionaryCourseOptions();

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
                options={options}
                value={filters.courseId}
                onChange={(courseId) => onChange({ courseId })}
            />
        </div>
    );
}
