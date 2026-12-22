import { describe, expect, it } from 'vitest';
import { buildMechanicFilterOptions } from '@/task/utils/tasks-bank-filters';
import { TASK_MECHANICS_FILTER_OPTIONS } from '@/task/data';
import type { ExamMechanicDropdownItem, ExamType } from '@/task/types';

// Опции дропдауна «Механика задания» фильтра банка: экзамен — его механики, иначе статический список.

function examMechanic(id: number, name: string, mechanic: ExamMechanicDropdownItem['mechanic']): ExamMechanicDropdownItem {
    return {
        id,
        mechanicKey: `KEY_${id}`,
        name,
        examTaskNumber: '1',
        formatVersion: 1,
        mechanic,
        formatRules: '{}',
        scoring: '{}',
    };
}

describe('buildMechanicFilterOptions', () => {
    it('обычные задания (examType null) — статический список механик задания', () => {
        expect(buildMechanicFilterOptions(null, [])).toEqual(
            TASK_MECHANICS_FILTER_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
        );
    });

    it('выбран экзамен — опции из его механик, value = id строкой', () => {
        const mechanics = [
            examMechanic(3, 'Чтение', 'TFNS'),
            examMechanic(1, 'Аудирование', 'MATCHING'),
        ];

        expect(buildMechanicFilterOptions('EGE' as ExamType, mechanics)).toEqual([
            { value: '3', label: 'Чтение' },
            { value: '1', label: 'Аудирование' },
        ]);
    });

    it('устные механики экзамена — в конце списка (как в форме создания)', () => {
        const mechanics = [
            examMechanic(2, 'Устная часть', 'SPEAKING_QUESTIONS'),
            examMechanic(1, 'Чтение', 'TFNS'),
        ];

        const options = buildMechanicFilterOptions('EGE' as ExamType, mechanics);

        expect(options.map((o) => o.value)).toEqual(['1', '2']);
    });
});
