import toBeImage from '@/grammar/assets/to-be.svg';

import { BaseTheoryCard } from '@/shared/ui-kit/BaseTheoryCard/BaseTheoryCard.tsx';


// Блок теории «To be»: переиспользуемый контент для страницы грамматики и уроков
// («Part 2. Present Simple» урока 1). Картинка — одна, в grammar/assets.
export function GrammarToBeTheory() {
    return (
        <BaseTheoryCard src={toBeImage} alt="Глагол to be: am, is, are с примерами местоимений" />
    );
}
