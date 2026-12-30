// Одиночный выбор с созданием новых записей «не выходя из формы» (react-select CreatableSelect,
// без isMulti) — пара к BaseSelectSingle и BaseSelectMultiCreatable: те же CSS-классы темы
// (BaseSelectShared) и стили одиночного выбора (BaseSelectSingle). Ввод нового названия →
// «Создать …» → запись создаётся на бэке и сразу выбирается.
import { useCallback } from 'react';
import CreatableSelect from 'react-select/creatable';
import type { DropdownIndicatorProps, ClearIndicatorProps } from 'react-select';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel';
import shared from '@/shared/ui-kit/BaseSelectShared/BaseSelectShared.module.scss';
import single from '@/shared/ui-kit/BaseSelectSingle/BaseSelectSingle.module.scss';
import styles from './BaseSelectSingleCreatable.module.scss';
import type { BaseSelectSingleCreatableProps } from './types';

type RSType<TValue extends string> = { readonly value: TValue; readonly label: string };

const selectStyles = {
    control: (base: Record<string, unknown>, { isDisabled }: { isDisabled: boolean }) => ({
        ...base,
        minHeight: 0,
        width: '100%',
        cursor: isDisabled ? 'not-allowed' : 'pointer',
    }),
    // Меню рендерится инлайн (без портала в body) — как в BaseSelectMulti/BaseSelectMultiCreatable:
    // портал в body ломает меню внутри BaseModal (transform+stacking), клики уходят в поля формы.
    menu: (base: Record<string, unknown>) => ({ ...base, zIndex: 300 }),
    valueContainer: (base: Record<string, unknown>) => ({ ...base, padding: '2px 8px' }),
};

export function BaseSelectSingleCreatable<TValue extends string = string>({
    options,
    value,
    onChange,
    placeholder = 'Выберите...',
    isDisabled,
    className,
    ariaLabel,
    error,
    label,
    isRequired,
    createLabel = 'Создать',
    onCreate,
}: BaseSelectSingleCreatableProps<TValue>) {
    type RSItem = RSType<TValue>;
    const selected = value !== '' ? (options.find((o) => o.value === value) ?? null) : null;

    // CreatableSelect вызывает onCreate, когда введено новое название и нажат Enter
    // (или клик «Создать …»). Успех: родитель обновит options, созданное значение
    // выбирается. Ошибка (null): текст ввода очищается, error показывается ниже.
    const handleCreateOption = useCallback(
        async (inputValue: string): Promise<void> => {
            const created = await onCreate(inputValue.trim());
            if (created == null) return;
            onChange(created);
        },
        [onCreate, onChange],
    );

    return (
        <div className={className} style={{ width: '100%' }}>
            <FormFieldLabel label={label} isRequired={isRequired} />
            <CreatableSelect<RSItem, false>
                options={options as ReadonlyArray<RSItem>}
                value={selected}
                onChange={(option) => {
                    if (option === null) {
                        onChange('' as unknown as TValue);
                    } else if (!Array.isArray(option)) {
                        onChange(option.value as TValue);
                    }
                }}
                onCreateOption={handleCreateOption}
                placeholder={placeholder}
                isDisabled={isDisabled}
                aria-label={ariaLabel}
                unstyled
                menuShouldBlockScroll={false}
                formatCreateLabel={(inputValue) => `Создать ${createLabel} «${inputValue}»`}
                isValidNewOption={(inputValue, _value, opts) => {
                    const trimmed = inputValue.trim();
                    if (!trimmed) return false;
                    return !opts.some((o) => o.label?.toLowerCase() === trimmed.toLowerCase());
                }}
                styles={selectStyles}
                components={{
                    DropdownIndicator: (props: DropdownIndicatorProps<RSItem, false>) => (
                        <div {...props.innerProps} className={shared.dropdownIndicator}>
                            <span className={shared.arrow} aria-hidden="true">▾</span>
                        </div>
                    ),
                    IndicatorSeparator: () => null,
                    ClearIndicator: (props: ClearIndicatorProps<RSItem, false>) => (
                        <div {...props.innerProps} className={shared.clearIndicator}>
                            <span aria-hidden="true">×</span>
                        </div>
                    ),
                }}
                classNames={{
                    control: ({ isFocused }) => `${shared.control} ${isFocused ? shared.controlFocused : ''}`,
                    valueContainer: () => shared.valueContainer,
                    singleValue: () => single.singleValue,
                    placeholder: () => shared.placeholder,
                    indicatorsContainer: () => shared.indicatorsContainer,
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
