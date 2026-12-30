export interface BaseSelectSingleCreatableProps<TValue extends string = string> {
    /** Плоский список опций (value — строка; числовые id кодируются через String(id)). */
    options: ReadonlyArray<{ value: TValue; label: string }>;
    /** Текущее значение ('' — ничего не выбрано). */
    value: TValue | '';
    onChange: (value: TValue) => void;
    placeholder?: string;
    isDisabled?: boolean;
    /** Дополнительный класс к контейнеру селекта. */
    className?: string;
    ariaLabel?: string;
    /** Текст ошибки для отображения под селектом. */
    error?: string;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
    /** Подпись создания: в меню показывается «Создать <createLabel> „…"». */
    createLabel?: string;
    /**
     * Создание новой записи по введённому названию. Успех: возвращается value созданной
     * записи (селект автоматически её выбирает). Ошибка: null — react-select очищает
     * текст ввода, текст ошибки показывается под селектом через error.
     */
    onCreate: (name: string) => Promise<TValue | null>;
}
