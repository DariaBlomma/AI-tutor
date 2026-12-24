import { attributeExtraAnswerToBlankPairs } from '@/reports/utils/attributeExtraAnswerToBlankPairs';
import type { WorkItemAnswerDto } from '@/reports/types';

/** Фабрика DTO позиции отчёта: парам correctAnswer задан, «лишним» — null. */
function item(overrides: Partial<WorkItemAnswerDto>): WorkItemAnswerDto {
    return {
        taskItemId: 1,
        position: 0,
        mechanic: 'MATCHING',
        prompt: null,
        data: '{"text":"Statement"}',
        correctAnswer: '1A',
        studentAnswer: null,
        correct: false,
        attemptsCount: 1,
        hintsGiven: 0,
        ...overrides,
    };
}

describe('attributeExtraAnswerToBlankPairs', () => {
    it('переносит токен «лишнего» на единственную пустую пару (опечатка 6E вместо 7E)', () => {
        const items = [
            item({ taskItemId: 11, position: 4, correctAnswer: '5E', studentAnswer: '5E', correct: true }),
            item({ taskItemId: 12, position: 5, correctAnswer: null, studentAnswer: '6E', correct: true }), // «лишнее» с вводом
            item({ taskItemId: 13, position: 6, correctAnswer: '7E', studentAnswer: null, correct: false }), // пара без ответа
        ];

        const result = attributeExtraAnswerToBlankPairs(items);

        // Пустая пара показывает реальный ввод ученика с его цифрой
        expect(result[2].studentAnswer).toBe('6E');
        expect(result[2].correctAnswer).toBe('7E');
        expect(result[2].correct).toBe(false); // вердикт не меняется: пары без ответа — ошибка
        // «Лишнее» сохраняет свой токен
        expect(result[1].studentAnswer).toBe('6E');
        // Исходный массив не мутируется
        expect(items[2].studentAnswer).toBeNull();
    });

    it('не атрибутирует при двух пустых парах — неоднозначно', () => {
        const items = [
            item({ taskItemId: 12, position: 5, correctAnswer: null, studentAnswer: '6E' }),
            item({ taskItemId: 13, position: 6, correctAnswer: '7E', studentAnswer: null }),
            item({ taskItemId: 14, position: 7, correctAnswer: '8G', studentAnswer: null }),
        ];

        expect(attributeExtraAnswerToBlankPairs(items)).toEqual(items);
    });

    it('не атрибутирует при двух «лишних» с ответом', () => {
        const items = [
            item({ taskItemId: 12, position: 4, correctAnswer: null, studentAnswer: '5E' }),
            item({ taskItemId: 13, position: 5, correctAnswer: null, studentAnswer: '6E' }),
            item({ taskItemId: 14, position: 6, correctAnswer: '7E', studentAnswer: null }),
        ];

        expect(attributeExtraAnswerToBlankPairs(items)).toEqual(items);
    });

    it('ничего не делает без «лишних» с ответом и без пустых пар', () => {
        const items = [
            item({ taskItemId: 11, position: 0, correctAnswer: '1A', studentAnswer: '1A', correct: true }),
            item({ taskItemId: 12, position: 1, correctAnswer: null, studentAnswer: null }), // «лишнее» без ввода
        ];

        expect(attributeExtraAnswerToBlankPairs(items)).toEqual(items);
    });

    it('не применяется к другим механикам', () => {
        const items = [
            item({ mechanic: 'TFNS', correctAnswer: 'T', studentAnswer: null }),
            item({ mechanic: 'TFNS', correctAnswer: 'F', studentAnswer: null }),
        ];

        expect(attributeExtraAnswerToBlankPairs(items)).toEqual(items);
    });
});
