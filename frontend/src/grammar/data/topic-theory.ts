// Реестр «тема грамматики → переиспользуемый блок теории» (компоненты из кода фронта).
// Используется страницей темы (/grammar/$topicId) и вкладкой «Теория», где статические
// блоки рендерятся картинками рядом с блоками из БД.

import type { ComponentType } from 'react';

import { GrammarAllTensesTheory } from '@/grammar/ui/base/GrammarAllTensesTheory/GrammarAllTensesTheory.tsx';
import { GrammarPresentSimpleTheory } from '@/grammar/ui/base/GrammarPresentSimpleTheory/GrammarPresentSimpleTheory.tsx';
import { GrammarToBeTheory } from '@/grammar/ui/base/GrammarToBeTheory/GrammarToBeTheory.tsx';

export const TOPIC_THEORY: Record<string, ComponentType> = {
    'present-simple': GrammarPresentSimpleTheory,
    'all-tenses': GrammarAllTensesTheory,
    'to-be': GrammarToBeTheory,
};
