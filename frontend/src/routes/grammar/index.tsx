import { createFileRoute } from '@tanstack/react-router';

import { GrammarTopicsView } from '@/grammar/ui/views/GrammarTopicsView/GrammarTopicsView.tsx';

// Список тем грамматики — статичный реестр, доступен обеим ролям без проверки роли.
export const Route = createFileRoute('/grammar/')({
    component: GrammarTopicsView,
});
