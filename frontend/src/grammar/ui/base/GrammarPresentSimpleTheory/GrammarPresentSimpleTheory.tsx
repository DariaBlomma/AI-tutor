import presentSimpleImage from '@/grammar/assets/present-simple.svg';

import { BaseTheoryCard } from '@/shared/ui-kit/BaseTheoryCard/BaseTheoryCard.tsx';


// Блок теории «Present Simple»: переиспользуемый контент для страницы грамматики и уроков
// («Part 2. Present Simple» урока 1). Картинка — одна, в grammar/assets.
export function GrammarPresentSimpleTheory() {
    return (
        <BaseTheoryCard src={presentSimpleImage} alt="Present Simple tense: affirmative, question, negative and frequency adverbs" />
    );
}
