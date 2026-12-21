import { useEffect, useMemo } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { RICH_TEXT_COLORS } from '@/shared/data';
import { FormFieldLabel } from '@/shared/ui-kit/FormFieldLabel/FormFieldLabel';
import { isRichTextBlank, normalizeRichText, toRichTextHtml } from '@/shared/utils';
import { ToolbarButton } from './ToolbarButton.tsx';
import type { RichTextEditorCoreProps } from './types';
import styles from './BaseRichTextEditor.module.scss';

// Набор расширений общий для всех редакторов. Из StarterKit выключено всё, чего нет в тулбаре:
// в данных остаются только абзацы, переносы, списки и выделения (жирный/курсив/подчёркивание).
const baseExtensions = [
    StarterKit.configure({
        heading: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        code: false,
        strike: false,
        link: false,
        trailingNode: false,
    }),
];

// Палитра цветов разметки (withColorPalette): TextStyle хранит цвет в атрибутах span,
// Color даёт команды setColor/unsetColor. В данных остаются span только из RICH_TEXT_COLORS —
// их показывает BaseRichTextViewer (whitelist в parseRichText).
const colorExtensions = [TextStyle, Color];

// Ядро rich-text редактора (Tiptap): тулбар + редактируемая область, контролируемое HTML-значение.
export function RichTextEditorCore({
    id,
    value,
    onChange,
    onBlur,
    placeholder,
    disabled,
    readOnly,
    className,
    label,
    isRequired,
    error,
    withColorPalette = false,
}: RichTextEditorCoreProps) {
    const isEditable = !disabled && !readOnly;
    const html = toRichTextHtml(value);
    const extensions = useMemo(
        () => (withColorPalette ? [...baseExtensions, ...colorExtensions] : baseExtensions),
        [withColorPalette],
    );

    const editorProps = useMemo(() => {
        // Tiptap принимает только строковые атрибуты — необязательные добавляем при наличии.
        const attributes: Record<string, string> = { class: styles.editor };
        const ariaLabel = label || placeholder;
        if (id) attributes.id = id;
        if (ariaLabel) attributes['aria-label'] = ariaLabel;
        return { attributes };
    }, [id, label, placeholder]);

    const editor = useEditor({
        extensions,
        content: html,
        editable: isEditable,
        // Кнопки тулбара (активность, undo/redo) и плейсхолдер читают состояние редактора при рендере.
        shouldRerenderOnTransaction: true,
        editorProps,
        onUpdate: ({ editor }) => onChange(normalizeRichText(editor.getHTML())),
        onBlur: () => onBlur?.(),
    });

    // Внешнее значение -> редактор, только при реальном расхождении: setContent сбрасывает выделение.
    // Значение пришло снаружи — update не эмитим и в историю отмены не кладём.
    useEffect(() => {
        if (!editor || editor.isDestroyed) return;
        const current = editor.getHTML();
        if (current !== html && normalizeRichText(current) !== normalizeRichText(html)) {
            editor
                .chain()
                .command(({ tr }) => {
                    tr.setMeta('addToHistory', false);
                    return true;
                })
                .setContent(html, { emitUpdate: false })
                .run();
        }
    }, [editor, html]);

    // Блокировка правки. Update не эмитим: смена режима — не изменение поля.
    useEffect(() => {
        if (editor && !editor.isDestroyed && editor.isEditable !== isEditable) {
            editor.setEditable(isEditable, false);
        }
    }, [editor, isEditable]);

    if (!editor) return null;

    return (
        <div className={styles.wrapper}>
            <FormFieldLabel label={label} isRequired={isRequired} />
            <div
                className={[
                    styles.container,
                    !isEditable ? styles.containerDisabled : '',
                    error ? styles.hasError : '',
                    className,
                ]
                    .filter(Boolean)
                    .join(' ')}
            >
                <div className={styles.toolbar}>
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        active={editor.isActive('bold')}
                        disabled={!isEditable}
                        title="Жирный"
                    >
                        <b>B</b>
                    </ToolbarButton>
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        active={editor.isActive('italic')}
                        disabled={!isEditable}
                        title="Курсив"
                    >
                        <i>I</i>
                    </ToolbarButton>
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleUnderline().run()}
                        active={editor.isActive('underline')}
                        disabled={!isEditable}
                        title="Подчёркнутый"
                    >
                        <u>U</u>
                    </ToolbarButton>
                    <div className={styles.divider} />
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleBulletList().run()}
                        active={editor.isActive('bulletList')}
                        disabled={!isEditable}
                        title="Маркированный список"
                    >
                        • Список
                    </ToolbarButton>
                    <ToolbarButton
                        onClick={() => editor.chain().focus().toggleOrderedList().run()}
                        active={editor.isActive('orderedList')}
                        disabled={!isEditable}
                        title="Нумерованный список"
                    >
                        1. Список
                    </ToolbarButton>
                    <div className={styles.divider} />
                    <ToolbarButton
                        onClick={() => editor.chain().focus().undo().run()}
                        disabled={!isEditable || !editor.can().undo()}
                        title="Отменить"
                    >
                        ↶
                    </ToolbarButton>
                    <ToolbarButton
                        onClick={() => editor.chain().focus().redo().run()}
                        disabled={!isEditable || !editor.can().redo()}
                        title="Повторить"
                    >
                        ↷
                    </ToolbarButton>
                    {withColorPalette && (
                        <>
                            <div className={styles.divider} />
                            {RICH_TEXT_COLORS.map((colorOption) => (
                                <ToolbarButton
                                    key={colorOption.value}
                                    onClick={() => editor.chain().focus().setColor(colorOption.value).run()}
                                    active={editor.isActive('textStyle', { color: colorOption.value })}
                                    disabled={!isEditable}
                                    title={colorOption.label}
                                >
                                    <span className={styles.colorSwatch} style={{ background: colorOption.value }} />
                                </ToolbarButton>
                            ))}
                            <ToolbarButton
                                onClick={() => editor.chain().focus().unsetColor().run()}
                                disabled={!isEditable}
                                title="Убрать цвет"
                            >
                                ✕
                            </ToolbarButton>
                        </>
                    )}
                </div>
                <div className={styles.body}>
                    <EditorContent editor={editor} />
                    {placeholder && isRichTextBlank(editor.getHTML()) && (
                        <div className={styles.placeholder}>{placeholder}</div>
                    )}
                </div>
            </div>
            {error && <span className={styles.errorMessage}>{error}</span>}
        </div>
    );
}
