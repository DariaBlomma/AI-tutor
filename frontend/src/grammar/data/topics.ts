import type { GrammarTopic } from '@/grammar/types';

// Статичный реестр тем грамматики (MVP). Блок теории по id — компонент в grammar/ui/base,
// карта id → блок — в роуте /grammar/$topicId; уроки переиспользуют те же блоки.
export const GRAMMAR_TOPICS: GrammarTopic[] = [
    {
        id: 'present-simple',
        title: 'Present Simple',
        description: 'Образование и употребление, формы глагола, вопросы и отрицания.',
    },
    {
        id: 'all-tenses',
        title: 'Все времена',
        description: 'Обзорная схема всех времён английского языка.',
    },
    {
        id: 'to-be',
        title: 'To be',
        description: 'Формы глагола to be: am, is, are.',
    },
];
