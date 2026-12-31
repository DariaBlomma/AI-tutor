export interface BaseSegmentedOption<TValue extends string = string> {
    value: TValue;
    label: string;
}

export interface BaseSegmentedControlProps<TValue extends string = string> {
    options: ReadonlyArray<BaseSegmentedOption<TValue>>;
    /** Выбранное значение — совпадает с value одной из опций. */
    value: TValue;
    onChange: (value: TValue) => void;
    /** Подпись группы для скринридера. */
    ariaLabel: string;
    isDisabled?: boolean;
}
