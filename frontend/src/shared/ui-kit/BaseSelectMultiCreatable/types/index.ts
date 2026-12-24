export interface BaseSelectMultiCreatableProps<TValue extends string = string> {
    /** Плоский список опций (value — строка; числовые id фильтров кодируются через String(id)). */
    options: ReadonlyArray<{ value: TValue; label: string }>;
    /** Значение — массив выбранных value. */
    value: readonly TValue[];
    onChange: (value: TValue[]) => void;
    placeholder?: string;
    isDisabled?: boolean;
    /** Дополнительный класс к контейнеру селекта. */
    className?: string;
    ariaLabel?: string;
    /** Текст ошибки для отображения под селектом. */
    error?: string;
    /** Показывать крестик очистки. По умолчанию — true. */
    isClearable?: boolean;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
    /** Подпись создания: «Создать курс» → в меню показывается «Создать курс „…"». */
    createLabel?: string;
    /**
     * Создание новой записи по введённому названию. Успех: возвращается value созданной
     * записи (селект автоматически её выбирает). Ошибка: null — react-select сам очищает
     * текст ввода при выборе опции, текст ошибки показывается селектом ниже через error.
     */
    onCreate: (name: string) => Promise<TValue | null>;
}
