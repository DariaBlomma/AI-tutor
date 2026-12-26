import allTensesImage from '@/grammar/assets/All_tenses. Basic meaning.png';

import styles from './AllTensesTheory.module.scss';

// Блок теории «Все времена»: переиспользуемый контент для страницы грамматики и уроков
// (первый шаг «Урок 1. All tenses / Present Simple»). Картинка — одна, в grammar/assets.
// Пока текста нет — схему дополним следующим шагом.
export function AllTensesTheory() {
    return (
        <div className={styles.theory}>
            <img src={allTensesImage} alt="Схема всех времён английского языка" className={styles.image} />
            <p className={styles.placeholder}>Пояснения к схеме появятся следующим шагом.</p>
        </div>
    );
}
