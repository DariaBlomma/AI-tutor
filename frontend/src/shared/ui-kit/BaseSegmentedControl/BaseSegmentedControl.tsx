import type { BaseSegmentedControlProps } from './types';

import styles from './BaseSegmentedControl.module.scss';

// Переключатель из сливающихся сегментов: один выбор из статических опций (фильтры «Все / Общие / ...»).
// Универсальный атом: опции и значения приходят извне, доменной логики нет.
export function BaseSegmentedControl<TValue extends string = string>({
    options,
    value,
    onChange,
    ariaLabel,
    isDisabled = false,
}: BaseSegmentedControlProps<TValue>) {
    return (
        <div className={styles.control} role="group" aria-label={ariaLabel}>
            {options.map((option) => {
                const isActive = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        className={`${styles.option} ${isActive ? styles.active : ''}`}
                        aria-pressed={isActive}
                        disabled={isDisabled}
                        onClick={() => onChange(option.value)}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}
