import type { WorkItemAnswerDto } from '@/reports/types';

/**
 * Атрибуция для показа: у пары matching без ответа вместо прочерка показывается токен,
 * который ученик ввёл для «лишнего» утверждения. Типовой случай — опечатка в цифре:
 * правильный ответ 7E, ученик написал 6E; токен уходит на «лишнее» утверждение №6,
 * а пара №7 остаётся без ответа. В разборе пара №7 показывает «Ответ ученика: 6E» —
 * цифра в токене сохраняется как есть, это реальный ввод ученика.
 *
 * Атрибуция однозначна только когда «лишних» с сохранённой буквой и пар без ответа
 * ровно по одной; иначе показ остаётся как есть (прочерки у пар). Вердикт и счётчики
 * атрибуция не меняет: пара без ответа остаётся ошибкой. Данные не мутируются —
 * возвращаются новые объекты.
 */
export function attributeExtraAnswerToBlankPairs(items: WorkItemAnswerDto[]): WorkItemAnswerDto[] {
    if (items.length === 0 || !items.every((item) => item.mechanic === 'MATCHING')) {
        return items;
    }

    const extrasWithAnswer = items.filter(
        (item) => item.correctAnswer == null && item.studentAnswer != null,
    );
    const blankPairs = items.filter(
        (item) => item.correctAnswer != null && item.studentAnswer == null,
    );
    if (extrasWithAnswer.length !== 1 || blankPairs.length !== 1) {
        return items;
    }

    const extraAnswer = extrasWithAnswer[0].studentAnswer;
    const blankPair = blankPairs[0];
    return items.map((item) =>
        item === blankPair ? { ...item, studentAnswer: extraAnswer } : item,
    );
}
