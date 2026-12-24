// Мультивыбор с созданием новых записей «не выходя из формы» (react-select CreatableSelect
// isMulti) — пара к BaseSelectMulti: те же CSS-классы темы. Используется для лексических
// тем и грамматических типов в форме задания: ввод нового названия → «Создать …» →
// запись создаётся на бэке и сразу выбирается.
import { useCallback } from 'react';
import CreatableSelect from 'react-select/creatable';
import type { MultiValue, DropdownIndicatorProps, ClearIndicatorProps } from 'react-select';
import type { BaseSelectMultiCreatableProps } from './types';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel';
import styles from './BaseSelectMultiCreatable.module.scss';

type RSType<TValue extends string> = { readonly value: TValue; readonly label: string };

export function BaseSelectMultiCreatable<TValue extends string = string>({
    options,
    value,
    onChange,
    placeholder = 'Выберите...',
    isDisabled,
    className,
    ariaLabel,
    error,
    isClearable = true,
    label,
    isRequired,
    createLabel = 'Создать',
    onCreate,
}: BaseSelectMultiCreatableProps<TValue>) {
    type RSItem = RSType<TValue>;
    const rsOptions: ReadonlyArray<RSItem> = options;
    const selected: RSItem[] = value
        .map((v) => options.find((o) => o.value === v))
        .filter((o): o is RSItem => o != null);

    const handleChange = useCallback(
        (next: MultiValue<RSItem>) => {
            onChange(next.map((o) => o.value));
        },
        [onChange],
    );

    // CreatableSelect вызывает эту функцию, когда пользователь вводит новое название
    // и нажимает Enter (или кликает «Создать …»). Успех: родитель обновит options,
    // созданное значение добавляется в выбор. react-select сам очищает текст ввода
    // при срабатывании создания (см. setValue → onInputChange('')), поэтому при ошибке
    // (null) поле ввода тоже пусто — текст ошибки показывается через error ниже.
    const handleCreateOption = useCallback(
        async (inputValue: string): Promise<void> => {
            const created = await onCreate(inputValue.trim());
            if (created == null) return;
            onChange([...value, created]);
        },
        [onCreate, onChange, value],
    );

    return (
        <div className={className} style={{ width: '100%' }}>
            <FormFieldLabel label={label} isRequired={isRequired} />
            <CreatableSelect<RSItem, true>
                isMulti
                options={rsOptions}
                value={selected}
                onChange={handleChange}
                onCreateOption={handleCreateOption}
                placeholder={placeholder}
                isDisabled={isDisabled}
                isClearable={isClearable}
                aria-label={ariaLabel}
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                unstyled
                menuPortalTarget={undefined}
                menuShouldBlockScroll={false}
                formatCreateLabel={(inputValue) => `Создать ${createLabel} «${inputValue}»`}
                isValidNewOption={(inputValue, _value, opts) => {
                    const trimmed = inputValue.trim();
                    if (!trimmed) return false;
                    return !opts.some((o) => o.label?.toLowerCase() === trimmed.toLowerCase());
                }}
                components={{
                    DropdownIndicator: (props: DropdownIndicatorProps<RSItem, true>) => (
                        <div {...props.innerProps} className={styles.dropdownIndicator}>
                            <span className={styles.arrow} aria-hidden="true">
                                ▾
                            </span>
                        </div>
                    ),
                    IndicatorSeparator: () => null,
                    ClearIndicator: (props: ClearIndicatorProps<RSItem, true>) => (
                        <div {...props.innerProps} className={styles.clearIndicator}>
                            <span aria-hidden="true">×</span>
                        </div>
                    ),
                }}
                classNames={{
                    control: ({ isFocused }) => `${styles.control} ${isFocused ? styles.controlFocused : ''}`,
                    valueContainer: () => styles.valueContainer,
                    placeholder: () => styles.placeholder,
                    indicatorsContainer: () => styles.indicatorsContainer,
                    multiValue: () => styles.multiValue,
                    multiValueLabel: () => styles.multiValueLabel,
                    multiValueRemove: () => styles.multiValueRemove,
                    menu: () => styles.menu,
                    menuList: () => styles.menuList,
                    option: ({ isSelected, isFocused }) =>
                        `${styles.option} ${isSelected ? styles.optionSelected : ''} ${isFocused ? styles.optionFocused : ''}`,
                }}
                styles={{
                    control: (base, { isDisabled: disabled }) => ({ ...base, minHeight: 0, width: '100%', cursor: disabled ? 'not-allowed' : 'pointer' }),
                    menuPortal: (base) => ({ ...base, zIndex: 300 }),
                    valueContainer: (base) => ({ ...base, padding: '2px 8px' }),
                }}
            />
            {error && <div className={styles.errorText}>{error}</div>}
        </div>
    );
}
