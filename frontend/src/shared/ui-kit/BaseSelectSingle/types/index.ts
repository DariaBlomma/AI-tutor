export interface BaseSelectOption<TValue extends string = string> {
    value: TValue;
    label: string;
}

export interface BaseSelectSingleProps<TValue extends string = string> {
    options: ReadonlyArray<BaseSelectOption<TValue>>;
    /** Пустая строка = ничего не выбрано — показывается плейсхолдер (как дефолтная опция фильтров). */
    value: TValue | null | undefined;
    onChange: (value: TValue) => void;
    placeholder?: string;
    isDisabled?: boolean;
    /** Дополнительный класс к контейнеру селекта. */
    className?: string;
    ariaLabel?: string;
    /** Показывать крестик очистки. По умолчанию — true. */
    isClearable?: boolean;
    /** Включить поиск по опциям. По умолчанию — false. */
    isSearchable?: boolean;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
}
