import type { ToolbarButtonProps } from './types';
import styles from './BaseRichTextEditor.module.scss';

// Кнопка тулбара rich-text редактора. onMouseDown предотвращён, чтобы клик не уводил
// выделение из редактора — иначе команда применяется к пустому выделению.
export function ToolbarButton({ onClick, active = false, disabled = false, title, children }: ToolbarButtonProps) {
    return (
        <button
            type="button"
            className={`${styles.toolbarButton} ${active ? styles.toolbarButtonActive : ''}`}
            aria-pressed={active}
            aria-label={title}
            title={title}
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
        >
            {children}
        </button>
    );
}
