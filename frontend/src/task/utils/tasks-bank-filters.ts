import type { BaseSelectOption } from '@/shared/ui-kit/BaseSelectSingle/types';
import { studentDisplayName } from '@/shared/utils';
import type { StudentBrief } from '@/student/types/models';
import { TASK_MECHANICS_FILTER_OPTIONS } from '@/task/data';
import { sortExamMechanicsForDropdown } from '@/task/utils/examFormat';
import type { ExamMechanicDropdownItem, StudentFilterListState, TasksBankQueryFilters, TasksQueryParams } from '@/task/types';

/** Параметры GET /api/tasks по серверным фильтрам банка: пустой фильтр не отправляем (undefined). */
export function buildTasksQueryParams(filters: TasksBankQueryFilters, page: number, size: number): TasksQueryParams {
    return {
        search: filters.search.trim() || undefined,
        taskTypeId: filters.grammarTypeId ?? undefined,
        mechanic: filters.mechanic ?? undefined,
        levels: filters.levels.length ? filters.levels : undefined,
        examType: filters.examType ?? undefined,
        // Точная экзамен-механика (id exam_mechanics): несколько экзамен-механик могут
        // мапиться на один tasks.mechanic — по нему они неотличимы.
        examMechanicId: filters.examMechanicId ?? undefined,
        // Фильтр по курсам: пустой мультиселект = не применять (undefined), иначе number[].
        courseIds: filters.courseIdsFilter.length ? filters.courseIdsFilter.map(Number) : undefined,
        includeMixed: filters.includeMixed,
        // Источник: код фиксированного или «CUSTOM» (свой вариант); не выбран — не отправляем.
        source: filters.source ?? undefined,
        // Фильтр «Не выполнено учеником»: ученик не выбран = не применять.
        excludePerformedByStudentId: filters.excludeStudentId ?? undefined,
        page,
        size,
    };
}

/** Опции селекта ученика: «Все ученики» (фильтр выключен) + ученики учителя по имени. */
export function buildStudentFilterOptions(students: StudentBrief[]): BaseSelectOption<string>[] {
    return [
        { value: '', label: 'Все ученики' },
        ...students.map((student) => ({ value: String(student.id), label: studentDisplayName(student) })),
    ];
}

/** Селект ученика: выключенность и плейсхолдер по состоянию загрузки списка учеников. */
export function getStudentSelectState(list: StudentFilterListState): { isDisabled: boolean; placeholder: string } {
    if (list.isLoading) return { isDisabled: true, placeholder: 'Загрузка учеников...' };
    if (list.isError) return { isDisabled: true, placeholder: 'Не удалось загрузить учеников' };
    if (list.isEmpty) return { isDisabled: true, placeholder: 'Нет учеников' };
    return { isDisabled: false, placeholder: 'Все ученики' };
}

/**
 * Опции дропдауна «Механика задания» фильтра банка (без «Все» — его добавляет верстка):
 * экзамен выбран — его ACTIVE-механики (устные последними, как в форме создания);
 * обычные задания — статический список механик задания.
 */
export function buildMechanicFilterOptions(
    examType: TasksBankQueryFilters['examType'],
    examMechanics: ExamMechanicDropdownItem[],
): BaseSelectOption<string>[] {
    if (examType == null) {
        return TASK_MECHANICS_FILTER_OPTIONS.map((o) => ({ value: o.value, label: o.label }));
    }
    return sortExamMechanicsForDropdown(examMechanics).map((m) => ({ value: String(m.id), label: m.name }));
}
