import { RICH_TEXT_COLORS } from '@/shared/data';
import styles from './SpeakingMarkupLegend.module.scss';

// Легенда цветной разметки ошибок устной части (всегда видима: рядом с полями «Ошибки»
// и «Комментарий» при проверке и в отчёте ученика). Цвета — из RICH_TEXT_COLORS (shared),
// те же, что пишет тулбар rich-text редактора.
export function SpeakingMarkupLegend() {
    return (
        <div className={styles.legend}>
            {RICH_TEXT_COLORS.map((colorOption) => (
                <div key={colorOption.value} className={styles.legendItem}>
                    <span className={styles.swatch} style={{ background: colorOption.value }} />
                    <span className={styles.label}>{colorOption.label}</span>
                </div>
            ))}
        </div>
    );
}
