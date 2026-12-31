import { useMemo } from 'react';

import { studentDisplayName } from '@/shared/utils';
import type { UseStudentSelectOptionsResult } from '@/teacher/types';
import { useTeacherStudents } from './useTeacherStudents.ts';

/** Опции селекта учеников («Имя Фамилия», value — строковый id) для фильтров и форм —
 *  один источник вместо одинаковой маппы в каждом использовании. */
export function useStudentSelectOptions(): UseStudentSelectOptionsResult {
    const { students, isLoading } = useTeacherStudents();
    const options = useMemo(
        () => students.map((student) => ({ value: String(student.id), label: studentDisplayName(student) })),
        [students],
    );
    return { options, isLoading };
}
