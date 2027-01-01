import * as Popover from '@radix-ui/react-popover';

import type { ConfirmDeletePopupProps } from './types';
import styles from './ConfirmDeletePopup.module.scss';

// Пустой прямоугольник — фолбэк, если якорь вдруг недоступен (кнопка размонтирована).
const EMPTY_RECT: DOMRect = new DOMRect();

// Попап подтверждения удаления — маленький «попвер» рядом с кнопкой удаления,
// НЕ полноэкранная модалка с затемнением. Реализован на Radix Popover: портал,
// автопозиционирование по якорю (кнопке), flip/shift в пределах экрана, закрытие по
// клику вне и Esc — всё из коробки. Текст передаёт вызывающая сторона (задания, словари…).
export function ConfirmDeletePopup({ text, busy = false, getAnchorRect, open, onOpenChange, onConfirm }: ConfirmDeletePopupProps) {
    return (
        <Popover.Root open={open} onOpenChange={(next) => !next && onOpenChange()}>
            {/* Невидимый якорь поверх кнопки-удаления конкретного элемента (координаты отдаёт вызывающая сторона). */}
            <Popover.Anchor virtualRef={{ current: { getBoundingClientRect: () => getAnchorRect() ?? EMPTY_RECT } }} />
            <Popover.Portal>
                <Popover.Content
                    className={styles.popup}
                    side="bottom"
                    align="end"
                    sideOffset={8}
                    collisionPadding={12}
                    onEscapeKeyDown={(e) => {
                        // Во время запроса на удаление Esc не закрывает попап.
                        if (busy) e.preventDefault();
                    }}
                    onPointerDownOutside={(e) => {
                        if (busy) e.preventDefault();
                    }}
                    onInteractOutside={(e) => {
                        if (busy) e.preventDefault();
                    }}
                >
                    <div className={styles.text}>{text}</div>
                    <div className={styles.actions}>
                        <Popover.Close asChild>
                            <button type="button" className={styles.btnGhost} disabled={busy}>
                                Отмена
                            </button>
                        </Popover.Close>
                        <button type="button" className={styles.btnDanger} onClick={onConfirm} disabled={busy}>
                            {busy ? 'Удаление…' : 'Удалить'}
                        </button>
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
