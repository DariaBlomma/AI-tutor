import allTensesImage from '@/grammar/assets/All_tenses.webp';

import { BaseTheoryCard } from '@/shared/ui-kit/BaseTheoryCard/BaseTheoryCard.tsx';


// Блок теории «Все времена»: переиспользуемый контент для страницы грамматики и уроков
// (первый шаг «Урок 1. All tenses / Present Simple»). Картинка — одна, в grammar/assets:
// WebP шириной 2400px, 229 КБ (исходник 9907×6459 PNG удалён).
export function GrammarAllTensesTheory() {
    return (
        <BaseTheoryCard src={allTensesImage} alt="Схема всех времён английского языка" />
    );
}
