// Базовый однострочный селект (react-select) в стиле проекта.
// Общие react-select-стили (контрол, плейсхолдер, меню, опции) — в BaseSelectShared,
// здесь только уникальные классы (см. BaseSelectSingle.module.scss).
// Стандартный подход для кликабельных элементов: hover/active меняют цвет, не размер
// (см. правило в shared/styles/global.scss).
import Select, {
  type GroupBase,
  type OptionsOrGroups,
  type StylesConfig,
  type ClearIndicatorProps,
} from "react-select";
import type { BaseSelectOption, BaseSelectSingleProps } from "./types";
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel';
import shared from '@/shared/ui-kit/BaseSelectShared/BaseSelectShared.module.scss';
import styles from "./BaseSelectSingle.module.scss";

// Стили react-select минимальны: всё остальное — CSS-модуль через classNames,
// чтобы наследовать CSS-переменные темы и псевдосостояния (:hover/:active).
const selectStyles: StylesConfig<BaseSelectOption<string>, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: 0,
    width: "100%",
    cursor: state.isDisabled ? "not-allowed" : "pointer",
  }),
  menu: (base) => ({ ...base, zIndex: 200 }),
  menuPortal: (base) => ({ ...base, zIndex: 300 }),
  valueContainer: (base) => ({ ...base, padding: "2px 8px" }),
  indicatorsContainer: (base) => ({
    ...base,
    gap: "8px",
    paddingRight: "4px",
  }),
  clearIndicator: (base) => ({
    ...base,
    opacity: 1,
    color: "var(--c3)",
    transition: "color 0.15s",
    "&:hover": {
      color: "var(--err)",
    },
  }),
};

export function BaseSelectSingle<TValue extends string = string>({
  options,
  value,
  onChange,
  placeholder = "Выберите...",
  isDisabled,
  className,
  ariaLabel,
  isClearable = true,
  isSearchable = false,
  label,
  isRequired,
}: BaseSelectSingleProps<TValue>) {
  // Пустая строка = ничего не выбрано (дефолтная опция фильтров) — как в мультиселекте,
  // показываем серый плейсхолдер, а не белое «выбранное» значение.
  const selected =
    value != null && value !== '' ? (options.find((o) => o.value === value) ?? null) : null;

  return (
    <div className={className} style={{ width: "100%" }}>
      <FormFieldLabel label={label} isRequired={isRequired} />
      <Select<BaseSelectOption<string>, false>
        options={
          options as unknown as OptionsOrGroups<
            BaseSelectOption<string>,
            GroupBase<BaseSelectOption<string>>
          >
        }
        value={selected}
        onChange={(option) => {
          if (option === null) {
            onChange('' as unknown as TValue);
          } else if (!Array.isArray(option)) {
            onChange(option.value as TValue);
          }
        }}
        placeholder={placeholder}
        isDisabled={isDisabled}
        isClearable={isClearable}
        isSearchable={isSearchable}
        aria-label={ariaLabel}
        styles={selectStyles}
        // Меню рендерится инлайн (без портала в body) — как в BaseSelectMulti/BaseSelectSingleCreatable:
        // портал в body ломает меню внутри BaseModal (Radix вешает pointer-events: none на body),
        // клики по опциям не проходят.
        menuPortalTarget={undefined}
        menuShouldBlockScroll={false}
        unstyled
        components={{
          DropdownIndicator: (props) => (
            <div {...props.innerProps} className={shared.dropdownIndicator}>
              <span className={shared.arrow} aria-hidden="true">
                ▾
              </span>
            </div>
          ),
          IndicatorSeparator: () => null,
          ClearIndicator: (props: ClearIndicatorProps<BaseSelectOption<string>, false>) => (
            <div {...props.innerProps} className={shared.clearIndicator}>
              <span aria-hidden="true">×</span>
            </div>
          ),
        }}
        classNames={{
          control: ({ isFocused }) =>
            `${shared.control} ${isFocused ? shared.controlFocused : ""}`,
          valueContainer: () => shared.valueContainer,
          singleValue: () => styles.singleValue,
          placeholder: () => shared.placeholder,
          indicatorsContainer: () => shared.indicatorsContainer,
          menu: () => shared.menu,
          menuList: () => shared.menuList,
          option: ({ isSelected, isFocused }) =>
            `${shared.option} ${isSelected ? shared.optionSelected : ""} ${isFocused ? shared.optionFocused : ""}`,
        }}
      />
    </div>
  );
}
