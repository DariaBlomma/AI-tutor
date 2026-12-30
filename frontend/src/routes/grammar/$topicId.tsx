import { createFileRoute, redirect } from '@tanstack/react-router';

import { GRAMMAR_TOPICS, TOPIC_THEORY } from '@/grammar/data';
import { GrammarTopicView } from '@/grammar/ui/views/GrammarTopicView/GrammarTopicView.tsx';

// Страница темы грамматики: карта id → переиспользуемый блок теории — общий реестр
// TOPIC_THEORY (grammar/data), его же вкладка «Теория» рендерит как картинки.
// Неизвестный id — на список тем.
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
