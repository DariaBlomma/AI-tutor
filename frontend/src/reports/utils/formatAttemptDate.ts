import { format } from 'date-fns';

/** Дата попытки в формате «06.11» (день.месяц). */
export function formatAttemptDate(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return format(date, 'dd.MM');
}
