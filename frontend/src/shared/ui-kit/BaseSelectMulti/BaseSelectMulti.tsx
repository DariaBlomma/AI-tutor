// Базовый мультивыбор (react-select isMulti) в стиле проекта — пара к BaseSelectSingle:
// та же библиотека; общие react-select-стили — в BaseSelectShared, здесь только чипы и ошибка.
// Чипы сверх maxVisibleChips сворачиваются в пассивный чип «+N» (имена скрытых — в нативном тултипе).
// Стандартный подход для кликабельных элементов: hover/active меняют цвет, не размер.
import Select, {
    components as selectComponents,
    type ClearIndicatorProps,
    type MultiValueProps,
    type StylesConfig,
} from 'react-select';
import type { BaseSelectMultiProps } from './types';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel';
import shared from '@/shared/ui-kit/BaseSelectShared/BaseSelectShared.module.scss';
import styles from './BaseSelectMulti.module.scss';

const selectStyles: StylesConfig<{ value: string; label: string }, true> = {
    control: (base) => ({ ...base, minHeight: 0, width: '100%', cursor: 'pointer' }),
    menuPortal: (base) => ({ ...base, zIndex: 300 }),
    valueContainer: (base) => ({ ...base, padding: '2px 8px' }),
    indicatorsContainer: (base) => ({
        ...base,
        gap: '8px',
        paddingRight: '4px',
    }),
};

export function BaseSelectMulti<TValue extends string = string>({
    options,
    value,
    onChange,
    placeholder = 'Выберите...',
    isDisabled,
    className,
    ariaLabel,
    error,
    components: externalComponents,
    isClearable = true,
    maxVisibleChips = 3,
    label,
    isRequired,
}: BaseSelectMultiProps<TValue>) {
    type RSType = { readonly value: string; readonly label: string };
    const rsOptions: ReadonlyArray<RSType> = options;
    const selected: RSType[] = value
        .map((v) => options.find((o) => o.value === v))
        .filter((o): o is { value: TValue; label: string } => o != null);

    return (
        <div className={className} style={{ width: '100%' }}>
            <FormFieldLabel label={label} isRequired={isRequired} />
            <Select<RSType, true>
                isMulti
                options={rsOptions}
                value={selected}
                onChange={(next) => onChange(next.map((o) => o.value as TValue))}
                placeholder={placeholder}
                isDisabled={isDisabled}
                isClearable={isClearable}
                aria-label={ariaLabel}
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                unstyled
                menuPortalTarget={undefined}
                menuShouldBlockScroll={false}
                styles={selectStyles}
                components={{
                    DropdownIndicator: (props) => (
                        <div {...props.innerProps} className={shared.dropdownIndicator}>
                            <span className={shared.arrow} aria-hidden="true">
                                ▾
                            </span>
                        </div>
                    ),
                    IndicatorSeparator: () => null,
                    ClearIndicator: (props: ClearIndicatorProps<RSType, true>) => (
                        <div {...props.innerProps} className={shared.clearIndicator}>
                            <span aria-hidden="true">×</span>
                        </div>
                    ),
                    // Видим только первые maxVisibleChips чипов, остальные прячем за «+N».
                    MultiValue: (props: MultiValueProps<RSType, true>) => {
                        if (props.index < maxVisibleChips) {
                            return <selectComponents.MultiValue {...props} />;
                        }
                        if (props.index > maxVisibleChips) {
                            return null;
                        }
                        const hidden = selected.slice(maxVisibleChips);
                        return (
                            <div
                                className={`${styles.multiValue} ${styles.multiValueMore}`}
                                title={hidden.map((option) => option.label).join(', ')}
                            >
                                <span className={styles.multiValueLabel}>+{hidden.length}</span>
                            </div>
                        );
                    },
                    ...externalComponents,
                }}
                classNames={{
                    control: ({ isFocused }) => `${shared.control} ${isFocused ? shared.controlFocused : ''}`,
                    valueContainer: () => `${shared.valueContainer} ${styles.valueContainer}`,
                    placeholder: () => shared.placeholder,
                    indicatorsContainer: () => shared.indicatorsContainer,
                    multiValue: () => styles.multiValue,
                    multiValueLabel: () => styles.multiValueLabel,
                    multiValueRemove: () => styles.multiValueRemove,
                    menu: () => shared.menu,
                    menuList: () => shared.menuList,
                    option: ({ isSelected, isFocused }) =>
                        `${shared.option} ${isSelected ? shared.optionSelected : ''} ${isFocused ? shared.optionFocused : ''}`,
                }}
            />
            {error && <div className={styles.errorText}>{error}</div>}
        </div>
    );
}
