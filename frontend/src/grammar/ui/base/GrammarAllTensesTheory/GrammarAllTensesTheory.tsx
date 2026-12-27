import allTensesImage from '@/grammar/assets/All_tenses. Basic meaning.png';

import styles from './GrammarAllTensesTheory.module.scss';

// Блок теории «Все времена»: переиспользуемый контент для страницы грамматики и уроков
// (первый шаг «Урок 1. All tenses / Present Simple»). Картинка — одна, в grammar/assets.
export function GrammarAllTensesTheory() {
    return (
        <div className={styles.theory}>
            <img src={allTensesImage} alt="Схема всех времён английского языка" className={styles.image} />
        </div>
    );
}
