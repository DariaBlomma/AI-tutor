import presentSimpleImage from '@/grammar/assets/present-simple.svg';

import styles from './GrammarPresentSimpleTheory.module.scss';

// Блок теории «Present Simple»: переиспользуемый контент для страницы грамматики и уроков
// («Part 2. Present Simple» урока 1). Картинка — одна, в grammar/assets.
export function GrammarPresentSimpleTheory() {
    return (
        <div className={styles.theory}>
            <img
                src={presentSimpleImage}
                alt="Present Simple tense: affirmative, question, negative and frequency adverbs"
                className={styles.image}
            />
        </div>
    );
}
