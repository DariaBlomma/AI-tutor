import { useMemo } from 'react';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle';
import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';
import type { ReportsStudentSelectProps } from '@/reports/types/ui';
import styles from './ReportsStudentSelect.module.scss';

/** Дропдаун выбора ученика (с поиском по имени) для страницы отчётов учителя. */
export function ReportsStudentSelect({ students, value, onChange, isLoading }: ReportsStudentSelectProps) {
    const options = useMemo<BaseSelectOption<string>[]>(
        () => students.map((student) => ({
            value: String(student.id),
            label: student.firstName && student.lastName
                ? `${student.firstName} ${student.lastName}`
                : student.userName,
        })),
        [students],
    );

    return (
        <div className={styles.select}>
            <BaseSelectSingle
                options={options}
                value={value != null ? String(value) : null}
                onChange={(next) => onChange(next ? Number(next) : null)}
                placeholder={isLoading ? 'Загрузка учеников...' : 'Выберите ученика'}
                isDisabled={isLoading}
                isSearchable
                ariaLabel="Выбор ученика"
            />
        </div>
    );
}
