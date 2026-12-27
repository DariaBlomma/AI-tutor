import styles from './GrammarPresentSimpleTheory.module.scss';

// Блок теории «Present Simple»: переиспользуемый контент для страницы грамматики и уроков.
// Пока заглушка — реальный текст и картинки добавит следующий шаг (картинки — в assets рядом).
export function GrammarPresentSimpleTheory() {
    return (
        <div className={styles.theory}>
            <p className={styles.placeholder}>
                Теория в разработке: правила, примеры и схемы появятся следующим шагом.
            </p>
        </div>
    );
}
