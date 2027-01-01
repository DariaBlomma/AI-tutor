import { BaseFilterField } from '@/shared/ui-kit/BaseFilterField/BaseFilterField.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { idToSelectValue, selectValueToId } from '@/shared/utils';
import type { DictionaryStatisticsFiltersProps } from '@/dictionary/types';

// Фильтр ученика страницы статистики словаря: опции — ученики словаря с историей тренировок.
// Значение приходит из URL роута (?studentId=) и пишется туда же через onChange.
export function DictionaryStatisticsFilters({ studentId, options, onChange }: DictionaryStatisticsFiltersProps) {
    return (
        <BaseFilterField label="Фильтр по ученику:">
            <BaseSelectSingle
                ariaLabel="Ученик"
                options={options}
                value={idToSelectValue(studentId)}
                onChange={(value) => onChange(selectValueToId(value))}
                placeholder="Все ученики"
                isSearchable
            />
        </BaseFilterField>
    );
}
