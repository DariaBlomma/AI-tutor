import {DatePreset, DateRange, FilterChipType, TaskApiFilters} from "@/task/types";

export * from './task-status';
export type { RSType, TaskCourseSelectMultiProps } from './task-course-select-multi';
export type { TaskInstructionSectionProps } from './task-instruction-section';
export type { TaskItemTypeSelectProps } from './task-item-type-select';
export type { TaskRefItem, TaskRefCrudPanelProps } from './task-ref-crud-panel';
export type { TaskBulkActionsBarProps } from './task-bulk-actions-bar';
export type { TaskExamFormatFieldsProps } from './exam-format-fields';
export type { TaskListeningMaterialProps } from './task-listening-material';

import type { ItemType } from '../models';

/** Действие, открываемое кнопками bulk-панели банка заданий (TasksBulkActionsBar). */
export type TasksBulkAction = 'to-course' | 'assign';

/** Метаданные механики пункта для селекта типов. */
export interface ItemTypeInfo {
    value: ItemType;
    label: string;
}

/** Локальное состояние одного пункта в конструкторе (до сборки payload). */
export interface TaskItemDraft {
    id: number;
    /** Механика задаётся выбором типа на уровне задания (ItemTypeSelect), но хранится в пункте —
     *  бэк принимает ItemType у каждого item (см. TaskItemRequest). */
    itemType: ItemType;
    /** Предложение с пропуском ___ (WORD_FORMATION/GAP_FILL) или утверждение (TFNS). */
    prompt: string;
    /** Ответ/эталон (WORD_FORMATION/GAP_FILL — вписываемое слово; TFNS — TRUE/FALSE/NOT STATED);
     *  не используется для MATCHING. */
    answer: string;
    /** WORD_FORMATION: слово-база (content.base). В prompt не дублируется — раннер сам
     *  отобразит его в скобках после пропуска. */
    base: string;
    /** GAP_FILL: необязательные опции-подсказки через запятую (content.options). */
    options: string;
    /** MATCHING: левая и правая части пары. */
    leftLabel: string;
    rightLabel: string;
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