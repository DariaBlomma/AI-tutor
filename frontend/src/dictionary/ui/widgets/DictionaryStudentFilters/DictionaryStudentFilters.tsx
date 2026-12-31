import { DictionaryCourseField } from '@/dictionary/ui/base/DictionaryCourseField/DictionaryCourseField.tsx';
import { useDictionaryCourseOptions } from '@/dictionary/hooks';
import type { DictionaryStudentFiltersProps } from '@/dictionary/types';

// Фильтры списка ученика: только курс — из каталога (ученику доступны привязанные к нему курсы).
// Значение приходит из URL (useStudentDictionaryListFilters) и пишется туда же через onChange.
export function DictionaryStudentFilters({ filters, onChange }: DictionaryStudentFiltersProps) {
    const { options } = useDictionaryCourseOptions();

    return (
        <DictionaryCourseField
            options={options}
            value={filters.courseId}
            onChange={(courseId) => onChange({ courseId })}
        />
    );
}
