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
            'Imagine that you are preparing a project with your friend. You have found some interesting material for the presentation and you want to read this text to your friend. You have 1.5 minutes to read the text silently, then be ready to read it out aloud. You will not have more than 1.5 minutes for reading it.',
    },
    {
        examType: 'OGE',
        examTaskNumber: '1',
        instruction:
            'You need to read the text aloud. You have 1.5 minutes to read the text silently, and then be ready to read it aloud. Remember that you will not have more than 2 minutes for reading aloud.',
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
        examTaskNumber: '37',
        instruction:
            'You have received an email message from your English-speaking pen-friend. Write an email to him.\n\nIn your message:\n\n— answer his questions;\n\n— ask 3 questions about the topic given in the task.\n\nWrite 100–140 words.\n\nRemember the rules of email writing.',
    },
    {
        examType: 'EGE',
        examTaskNumber: '38',
        instruction:
            'Imagine that you are doing a project on a certain topic together with your friend. You have found some data on the subject — the results of the opinion polls (see the table and the pie chart below). Comment on the data and give your opinion on the subject of the project.\n\nWrite 200–250 words.',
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
        examTaskNumber: '35',
        instruction:
            'You have 30 minutes to do this task.\n\nYou have received an email message from your English-speaking pen-friend. Write a message to him and answer his 3 questions.\n\nWrite 100–120 words.\n\nRemember the rules of letter writing.',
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
