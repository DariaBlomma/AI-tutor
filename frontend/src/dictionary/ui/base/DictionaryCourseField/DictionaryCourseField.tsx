import { BaseFilterField } from '@/shared/ui-kit/BaseFilterField/BaseFilterField.tsx';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.tsx';
import { idToSelectValue, selectValueToId } from '@/shared/utils';
import type { DictionaryCourseFieldProps } from '@/dictionary/types';

// Поле «Курс» в фильтрах списков словарей (учителя и ученика): подпись и селект. Опции и значение
// приходят пропсами — само ничего не загружает.
export function DictionaryCourseField({ options, value, onChange }: DictionaryCourseFieldProps) {
    return (
        <BaseFilterField label="Курс:">
            <BaseSelectSingle
                ariaLabel="Курс"
                options={options}
                value={idToSelectValue(value)}
                onChange={(courseId) => onChange(selectValueToId(courseId))}
                placeholder="Все курсы"
            />
        </BaseFilterField>
    );
}
