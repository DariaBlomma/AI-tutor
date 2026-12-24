import type { ExamType } from '@/task/types';

/**
 * Готовые инструкции для ученика по экзамен-форматам (exam_year = 2027).
 * Подставляются в поле «Инструкция» при выборе экзамен-механики.
 * Ключ подбора — пара (examType + examTaskNumber), т.к. drop-down механики отдаёт номер задания.
 * Тексты — из описания экзамен-форматов (эпос 1, раздел 7).
 */
export interface ExamInstructionEntry {
    examType: ExamType;
    /** Номер задания: "1", "19-24", "1-4" и т.п. (ExamMechanicDropdownItem.examTaskNumber). */
    examTaskNumber: string;
    instruction: string;
}

export const EXAM_INSTRUCTIONS: ExamInstructionEntry[] = [
    {
        examType: 'EGE',
        examTaskNumber: '1',
        instruction:
            'Прослушайте запись и установите соответствие между высказываниями говорящих A–F и утверждениями из списка 1–7. Одно утверждение лишнее. В ответе запишите строго 6 пар «буква говорящего + номер утверждения» через пробел, например: A3 B1 C5 D7 E2 F4.',
    },
    {
        examType: 'EGE',
        examTaskNumber: '2',
        instruction:
            'Study the advertisement. In 1.5 minutes you are to ask four direct questions to find out about the following:',
    },
    {
        examType: 'EGE',
        examTaskNumber: '3',
        instruction:
            'You are going to give an interview. You have to answer five questions. Give full answers to the questions (2–3 sentences).\n\nRemember that you have 40 seconds to answer each question.',
    },
    {
        examType: 'EGE',
        examTaskNumber: '4',
        instruction:
            'Imagine that you are doing a project with your friend. You have found two photos to illustrate the project but for some reason your friend cannot see them. Explain to your friend why you think these photos are suitable for the project.\n\nSpeak for not more than 2 minutes (12–15 sentences). You have to talk continuously.',
    },
    {
        examType: 'EGE',
        examTaskNumber: '19-24',
        instruction:
            'Прочитайте текст. В заданиях 19–24 из слов в скобках образуйте грамматическую форму так, чтобы она соответствовала содержанию текста (времена, причастия, степени сравнения, формы глагола и т.п.).',
    },
    {
        examType: 'EGE',
        examTaskNumber: '25-29',
        instruction:
            'Прочитайте текст. В заданиях 25–29 образуйте от слов в скобках однокоренные слова нужной части речи с помощью приставок и суффиксов так, чтобы они грамматически и лексически соответствовали содержанию текста.',
    },
    {
        examType: 'OGE',
        examTaskNumber: '1-4',
        instruction:
            'Прослушайте запись дважды. К каждому из четырёх вопросов (A–D) выберите один из трёх вариантов ответа: 1, 2 или 3. В ответе запишите последовательность из четырёх цифр, например: 2314.',
    },
    {
        examType: 'OGE',
        examTaskNumber: '2',
        instruction:
            'You are going to take part in a telephone survey. You have to answer six questions. Give full answers to the questions. Remember that you have 40 seconds to answer each question.',
    },
    {
        examType: 'OGE',
        examTaskNumber: '3',
        instruction:
            'You are going to give a talk about a certain topic. You will have to start in 1.5 minutes and speak for not more than 2 minutes (10–12 sentences).\n\nRemember that you have to talk continuously.',
    },
    {
        examType: 'OGE',
        examTaskNumber: '20-28',
        instruction:
            'Прочитайте текст. В заданиях 20–28 преобразуйте слова, данные заглавными буквами в начальной форме, в нужную грамматическую форму так, чтобы они соответствовали содержанию текста (времена, причастия, степени сравнения, пассив).',
    },
    {
        examType: 'OGE',
        examTaskNumber: '29-34',
        instruction:
            'Прочитайте текст. В заданиях 29–34 преобразуйте слово, данное заглавными буквами, в однокоренное слово нужной части речи с помощью приставок и суффиксов так, чтобы оно грамматически и лексически соответствовало содержанию текста.',
    },
    {
        examType: 'OGE',
        examTaskNumber: '13-19',
        instruction:
            'Прочитайте текст. Для каждого из семи утверждений (13–19) определите, соответствует ли оно содержанию текста, и запишите цифру: 1 — True (соответствует), 2 — False (не соответствует), 3 — Not stated (нет информации в тексте).',
    },
];
