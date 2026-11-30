import { ITEM_TYPE_LABELS } from '@/task/data';
import type { ItemType } from '@/task/types';

/**
 * Человекочитаемая подпись механики по ключу (enum ItemType).
 * Для неизвестного ключа — сам ключ, для пустого — «—».
 */
export function formatMechanic(mechanic: string | null): string {
    if (!mechanic) return '—';
    return ITEM_TYPE_LABELS[mechanic as ItemType] ?? mechanic;
}
