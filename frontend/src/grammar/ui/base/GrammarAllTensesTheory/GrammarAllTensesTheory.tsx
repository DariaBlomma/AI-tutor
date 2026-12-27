import allTensesImage from '@/grammar/assets/All_tenses.webp';

import styles from './GrammarAllTensesTheory.module.scss';

// Блок теории «Все времена»: переиспользуемый контент для страницы грамматики и уроков
// (первый шаг «Урок 1. All tenses / Present Simple»). Картинка — одна, в grammar/assets:
// WebP шириной 2400px, 229 КБ (исходник 9907×6459 PNG удалён).
export function GrammarAllTensesTheory() {
    return (
        <div className={styles.theory}>
            <img src={allTensesImage} alt="Схема всех времён английского языка" className={styles.image} />
        </div>
    );
}
