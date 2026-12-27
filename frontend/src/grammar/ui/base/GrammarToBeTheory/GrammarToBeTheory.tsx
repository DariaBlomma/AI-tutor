import toBeImage from '@/grammar/assets/to-be.svg';

import styles from './GrammarToBeTheory.module.scss';

// Блок теории «To be»: переиспользуемый контент для страницы грамматики и уроков
// («Part 2. Present Simple» урока 1). Картинка — одна, в grammar/assets.
export function GrammarToBeTheory() {
    return (
        <div className={styles.theory}>
            <img
                src={toBeImage}
                alt="Глагол to be: am, is, are с примерами местоимений"
                className={styles.image}
            />
        </div>
    );
}
