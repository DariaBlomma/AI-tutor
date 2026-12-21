import type { ReactNode } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';

/** Пропсы кнопки тулбара rich-text редактора. */
export interface ToolbarButtonProps {
    onClick: () => void;
    /** Активна ли соответствующая команда (выделение внутри жирного/курсива и т.п.). */
    active?: boolean;
    disabled?: boolean;
    /** Подсказка (title) и доступное имя кнопки. */
    title: string;
    children: ReactNode;
}

/** Пропсы ядра редактора (RichTextEditorCore): контролируемое HTML-значение. */
export interface RichTextEditorCoreProps {
    /** id редактируемой области. */
    id?: string;
    /**
     * Значение — HTML. Чистый текст с переносами строк (старые данные) показывается абзацами
     * и превращается в HTML только после правки.
     */
    value: string;
    /** Изменение содержимого: HTML, пустое содержимое — ''. */
    onChange: (value: string) => void;
    onBlur?: () => void;
    /** Видимый лейбл над полем. */
    label?: string;
    /** Показывать красную звёздочку перед лейблом. */
    isRequired?: boolean;
    /** Текст ошибки под полем. */
    error?: string;
    placeholder?: string;
    /** Блокировка правки (тулбар и содержимое недоступны). */
    disabled?: boolean;
    /** То же, что disabled: у редактора одно состояние «только чтение». */
    readOnly?: boolean;
    /** Дополнительный класс к контейнеру редактора. */
    className?: string;
    /**
     * Тулбар с палитрой цветов разметки (устная часть ЕГЭ: RICH_TEXT_COLORS, 4 цвета + сброс).
     * По умолчанию выключено — обычный тулбар расшифровки не меняется.
     */
    withColorPalette?: boolean;
}

/**
 * Пропсы BaseRichTextEditor. Два режима:
 * - react-hook-form: control + name — значение и ошибку отдаёт Controller;
 * - контролируемый: value + onChange (+ onBlur).
 */
export interface BaseRichTextEditorProps<T extends FieldValues = FieldValues>
    extends Omit<RichTextEditorCoreProps, 'value' | 'onChange'> {
    control?: Control<T>;
    /** Имя поля формы для Controller. */
    name?: Path<T>;
    value?: string;
    onChange?: (value: string) => void;
}
