import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

/** Название месяца с годом для заголовка группы месяцев: «Ноябрь 2026». */
export function formatMonthLabel(year: number, month: number): string {
    const date = new Date(year, month - 1, 1);
    const label = format(date, 'LLLL yyyy', { locale: ru });
    return label.charAt(0).toUpperCase() + label.slice(1);
}
