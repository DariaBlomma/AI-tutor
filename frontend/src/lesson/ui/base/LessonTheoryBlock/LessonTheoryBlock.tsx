import { toImageUrl } from '@/shared/utils';
import { BaseTheoryCard } from '@/shared/ui-kit/BaseTheoryCard/BaseTheoryCard.tsx';
import { LessonTheoryRow } from '@/lesson/ui/base/LessonTheoryRow/LessonTheoryRow.tsx';
import type { LessonTheoryBlockProps } from '@/lesson/types';

// Блок теории в уроке: ряд LessonTheoryRow (flex, wrap, минимум 320px на карточку),
// карточки — BaseTheoryCard «картинка + подпись» (снимки БД-блоков). Теория только
// с бэка: статические темы из кода (staticTopicId) больше не отображаются — элемент
// со staticTopicId из старого контента молча пропускается (файлы статики в коде остались).
export function LessonTheoryBlock({ items }: LessonTheoryBlockProps) {
    return (
        <LessonTheoryRow>
            {items.map((item) => ('theoryId' in item ? (
                <BaseTheoryCard
                    key={item.theoryId}
                    src={toImageUrl(item.theoryImages[0] ?? '')}
                    alt="Theory illustration"
                    caption={item.theoryText}
                />
            ) : null))}
        </LessonTheoryRow>
    );
}
