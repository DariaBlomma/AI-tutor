// Статичный реестр тем грамматики: страница теории по id, блок теории переиспользуется в уроках.

import type { ReactNode } from 'react';

/** Тема грамматики: slug для адреса, название, краткое описание. Контент — блок теории в ui/base. */
export interface GrammarTopic {
    id: string;
    title: string;
    description: string | null;
}

/** Пропсы страницы теории по теме. */
export interface GrammarTopicViewProps {
    topic: GrammarTopic;
    children: ReactNode;
}
