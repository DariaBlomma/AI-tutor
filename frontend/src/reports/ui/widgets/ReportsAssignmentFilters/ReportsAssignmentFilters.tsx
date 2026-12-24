import { useMemo, useCallback } from 'react';
import { PRESET_LABELS } from '@/student/utils/datePresets.ts';
import {
    EXECUTION_VARIANT_FILTER_LABELS,
    EXECUTION_VARIANT_VALUES,
    FILTER_CHIP_LABELS,
    UITaskStatus,
    type FilterChipType,
} from '@/task/utils';
import { ExecutionVariant } from '@/task/types';
import { BaseSelectSingle } from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle';
import { DateTimePicker } from '@/shared/ui-kit/DateTimePicker/DateTimePicker';
import type { DatePreset } from '@/task/utils';
import type { ReportsAssignmentFiltersProps } from '@/reports/types/ui';
import styles from './ReportsAssignmentFilters.module.scss';

/** Статусы, для которых показывается выбор периода (только закрытые). */
const PRESET_STATUSES: FilterChipType[] = [UITaskStatus.COMPLETED, UITaskStatus.OVERDUE];

/** Порядок чипов-статусов в фильтре (общий для ученика и учителя). */
const STATUS_ORDER: FilterChipType[] = [
    'all',
    UITaskStatus.NEW,
    UITaskStatus.URGENT,
    UITaskStatus.IN_PROGRESS,
    UITaskStatus.PENDING_REVIEW,
    UITaskStatus.NEEDS_REVISION,
    UITaskStatus.COMPLETED,
    UITaskStatus.OVERDUE,
];

const STATUS_OPTIONS = STATUS_ORDER.map((value) => ({ value, label: FILTER_CHIP_LABELS[value] }));

/** Опции дропдауна вариантов выполнения. Пустое значение (сброс) = любые варианты. */
const VARIANT_FILTER_OPTIONS = EXECUTION_VARIANT_VALUES.map((value) => ({
    value,
    label: EXECUTION_VARIANT_FILTER_LABELS[value],
}));

export function ReportsAssignmentFilters({
    statusFilter,
    onStatusChange,
    datePreset,
    onDatePresetChange,
    onDatePresetClear,
    dateRange,
    onDateRangeChange,
    examMode,
    onExamModeChange,
    variantFilter,
    onVariantFilterChange,
}: ReportsAssignmentFiltersProps) {
    const isCustom = datePreset === 'custom';
    const showPresets = PRESET_STATUSES.includes(statusFilter);

    const handleDateFromChange = useMemo(() => (value: string) => {
        onDateRangeChange({ ...dateRange, from: value });
    }, [dateRange, onDateRangeChange]);

    const handleDateToChange = useMemo(() => (value: string) => {
        onDateRangeChange({ ...dateRange, to: value });
    }, [dateRange, onDateRangeChange]);

    const handlePresetClear = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onDatePresetClear();
    }, [onDatePresetClear]);

    return (
        <div className={styles.filters}>
            <div className={styles.statusChips}>
                {STATUS_OPTIONS.map((option) => (
                    <button
                        key={option.value}
                        className={`${styles.chip} ${statusFilter === option.value ? styles.active : ''}`}
                        onClick={() => onStatusChange(option.value)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            {/* Вариант выполнения — виден всегда; сброс/пустое значение = любые варианты. */}
            <div className={styles.variantRow}>
                <div className={styles.variantSelect}>
                    <BaseSelectSingle<ExecutionVariant>
                        options={VARIANT_FILTER_OPTIONS}
                        value={variantFilter}
                        onChange={(v) => onVariantFilterChange(v || null)}
                        placeholder="Все варианты выполнения"
                        ariaLabel="Вариант выполнения"
                        isClearable
                    />
                </div>
            </div>

            {showPresets && (
                <div className={styles.dateFilters}>
                    <div className={styles.controlsRow}>
                        <div className={styles.presetChips}>
                        {(['today', 'week', 'month', 'custom'] as DatePreset[]).map((preset) => (
                            <button
                                key={preset}
                                className={`${styles.presetChip} ${datePreset === preset ? styles.active : ''}`}
                                onClick={() => onDatePresetChange(preset)}
                            >
                                {PRESET_LABELS[preset]}
                                {datePreset === preset && (
                                    <span
                                        className={styles.presetClear}
                                        onClick={handlePresetClear}
                                        aria-label="Сбросить пресет"
                                        role="button"
                                        tabIndex={0}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') handlePresetClear(e as unknown as React.MouseEvent);
                                        }}
                                    >
                                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M2 2L10 10M10 2L2 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                                        </svg>
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                        {statusFilter === UITaskStatus.COMPLETED && (
                            <div className={styles.examSwitch}>
                                <button
                                    type="button"
                                    className={`${styles.examOption} ${!examMode ? styles.examActive : ''}`}
                                    onClick={() => onExamModeChange(false)}
                                >
                                    Обычные
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.examOption} ${examMode ? styles.examActive : ''}`}
                                    onClick={() => onExamModeChange(true)}
                                >
                                    Экзамен
                                </button>
                            </div>
                        )}
                    </div>

                    {isCustom && (
                        <div className={styles.datePickers}>
                            <div className={styles.datePickerGroup}>
                                <span className={styles.dateLabel}>С</span>
                                <DateTimePicker
                                    value={dateRange.from || ''}
                                    onChange={handleDateFromChange}
                                    onClear={() => handleDateFromChange('')}
                                />
                            </div>
                            <div className={styles.datePickerGroup}>
                                <span className={styles.dateLabel}>По</span>
                                <DateTimePicker
                                    value={dateRange.to || ''}
                                    onChange={handleDateToChange}
                                    onClear={() => handleDateToChange('')}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
