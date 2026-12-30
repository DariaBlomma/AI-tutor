import { toImageUrl } from '@/shared/utils';
import { BaseTheoryCard } from '@/shared/ui-kit/BaseTheoryCard/BaseTheoryCard.tsx';
import { LessonTheoryRow } from '@/lesson/ui/base/LessonTheoryRow/LessonTheoryRow.tsx';
import { TOPIC_THEORY } from '@/grammar/data';
import type { LessonTheoryBlockProps } from '@/lesson/types';

// Блок теории в уроке: ряд LessonTheoryRow (flex, wrap, минимум 320px на карточку),
// карточки — BaseTheoryCard «картинка + подпись» (снимки БД-блоков) и статические
// темы из кода (TOPIC_THEORY). Снимок блока — в контенте урока; названий у блока нет.
export function LessonTheoryBlock({ items }: LessonTheoryBlockProps) {
    return (
        <LessonTheoryRow>
            {items.map((item) => ('staticTopicId' in item ? (() => {
                const StaticTheory = TOPIC_THEORY[item.staticTopicId];
                return StaticTheory ? <StaticTheory key={item.staticTopicId} /> : null;
            })() : (
                <BaseTheoryCard
                    key={item.theoryId}
                    src={toImageUrl(item.theoryImages[0] ?? '')}
                    alt="Theory illustration"
                    caption={item.theoryText}
                />
            )))}
        </LessonTheoryRow>
    );
}
