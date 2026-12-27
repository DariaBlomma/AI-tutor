import type { ComponentType } from 'react';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { GRAMMAR_TOPICS } from '@/grammar/data';
import { GrammarAllTensesTheory } from '@/grammar/ui/base/GrammarAllTensesTheory/GrammarAllTensesTheory.tsx';
import { GrammarPresentSimpleTheory } from '@/grammar/ui/base/GrammarPresentSimpleTheory/GrammarPresentSimpleTheory.tsx';
import { GrammarToBeTheory } from '@/grammar/ui/base/GrammarToBeTheory/GrammarToBeTheory.tsx';
import { GrammarTopicView } from '@/grammar/ui/views/GrammarTopicView/GrammarTopicView.tsx';

// Страница темы грамматики: карта id → переиспользуемый блок теории.
// Эти же блоки уроки встраивают в шаг теории. Неизвестный id — на список тем.
const TOPIC_THEORY: Record<string, ComponentType> = {
    'present-simple': GrammarPresentSimpleTheory,
    'all-tenses': GrammarAllTensesTheory,
    'to-be': GrammarToBeTheory,
};

export const Route = createFileRoute('/grammar/$topicId')({
    loader: async ({ params }) => {
        if (!TOPIC_THEORY[params.topicId]) {
            throw redirect({ to: '/grammar' });
        }
        return { topicId: params.topicId };
    },
    component: GrammarTopicRoute,
});

function GrammarTopicRoute() {
    const { topicId } = Route.useParams();
    const topic = GRAMMAR_TOPICS.find((item) => item.id === topicId) ?? null;
    const Theory = TOPIC_THEORY[topicId] ?? null;
    if (!topic || !Theory) {
        return null;
    }
    return (
        <GrammarTopicView topic={topic}>
            <Theory />
        </GrammarTopicView>
    );
}
