import type { ResultTone } from '@/reports/types/ui';

/**
 * Цветовая градация результата по проценту выполнения:
 * 100 — perfect, 80–99 — good, 60–79 — average, 40–59 — belowAverage, < 40 — low.
 */
export function getResultTone(percent: number): ResultTone {
    if (percent >= 100) return 'perfect';
    if (percent >= 80) return 'good';
    if (percent >= 60) return 'average';
    if (percent >= 40) return 'belowAverage';
    return 'low';
}
