import type { DatePreset, DateRange, FilterChipType } from '@/task/utils';
import type { TaskApiFilters } from '../models';

export type { RSType, TaskCourseSelectMultiProps } from './task-course-select-multi';
export type { TaskInstructionSectionProps } from './task-instruction-section';
export type { TaskMechanicSelectProps } from './task-mechanic-select';
export type { TaskRefItem, TaskRefCrudPanelProps } from './task-ref-crud-panel';
export type { TaskBulkActionsBarProps } from './task-bulk-actions-bar';
export type { TaskExamFormatFieldsProps } from './exam-format-fields';
export type { TaskListeningMaterialProps } from './task-listening-material';
export type { TaskTranscriptProps } from './task-transcript';
export * from './tasks-bank-page';

import type { TaskMechanic } from '../models';

/** Действие, открываемое кнопками bulk-панели банка заданий (TasksBulkActionsBar). */
export type TasksBulkAction = 'to-course' | 'assign';

/** Метаданные механики задания для селекта. */
export interface TaskMechanicInfo {
    value: TaskMechanic;
    label: string;
}

/** Локальное состояние одного пункта в конструкторе (до сборки payload). */
export interface TaskItemDraft {
    id: number;
    /** Предложение с пропуском ___ (WORD_FORMATION/GAP_FILL) или утверждение (TFNS). */
    prompt: string;
    /** Ответ/эталон (WORD_FORMATION/GAP_FILL — вписываемое слово; TFNS — TRUE/FALSE/NOT STATED). */
    answer: string;
    /** WORD_FORMATION: слово-база (data.base). В prompt не дублируется — раннер сам
     *  отобразит его в скобках после пропуска. */
    base: string;
    /** GAP_FILL: необязательные опции-подсказки через запятую (data.options). */
    options: string;
    /** Пояснение ко всем типам. */
    explanation: string;
}

/** Результат хука. */
export interface UseTaskFiltersResult {
    statusFilter: FilterChipType;
    setStatusFilter: (status: FilterChipType) => void;
    datePreset: DatePreset;
    setDatePreset: (preset: DatePreset) => void;
    dateRange: DateRange;
    setDateRange: (range: DateRange) => void;
    page: number;
    setPage: (page: number) => void;
    apiParams: TaskApiFilters;
    resetFilters: () => void;
}