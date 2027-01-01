import * as Popover from '@radix-ui/react-popover';

import styles from './DictionaryReviewHintPopup.module.scss';

/** Пустой прямоугольник — фолбэк, если якорь вдруг недоступен (кнопка размонтирована). */
const EMPTY_RECT: DOMRect = new DOMRect();

export interface DictionaryReviewHintPopupProps {
    text: string;
    getAnchorRect: () => DOMRect | null;
    open: boolean;
    onOpenChange: () => void;
}

// Попап-подсказка у кнопки проверки в строке списка: общий словарь без выбранного ученика —
// «сначала выберите ученика». Тот же компактный «попвер», что и у подтверждения удаления,
// но без кнопок: закрывается кликом вне и Esc.
export function DictionaryReviewHintPopup({ text, getAnchorRect, open, onOpenChange }: DictionaryReviewHintPopupProps) {
    return (
        <Popover.Root open={open} onOpenChange={(next) => !next && onOpenChange()}>
            {/* Невидимый якорь поверх кнопки проверки конкретной строки (координаты отдаёт таблица). */}
            <Popover.Anchor virtualRef={{ current: { getBoundingClientRect: () => getAnchorRect() ?? EMPTY_RECT } }} />
            <Popover.Portal>
                <Popover.Content
                    className={styles.popup}
                    side="bottom"
                    align="end"
                    sideOffset={8}
                    collisionPadding={12}
                >
                    <div className={styles.text}>{text}</div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
