import { GapKind } from '@/grammar/types';
import type { GapItem, GapTextExerciseContent } from '@/grammar/types';
import type { SpeakingQuestionGroup } from '@/lesson/types';

// Урок 3 курса ЕГЭ «New Year Holidays: The Russian "Boxing Day": Svyatki and Kolyadki»:
// упражнение «текст с пропусками» (только глагольные пропуски — банка слов нет) с
// автопроверкой на фронте. Правильные ответы — только для кода и валидации,
// в интерфейс не выводятся (решение пользователя). Абзацы хранятся с маркерами {[gapId|подсказка]}.

export const LESSON_3_INSTRUCTION =
    'Put the verbs in brackets into the correct tense: Present Simple, Past Simple, Present Perfect, used to, would, Present Continuous.';

export const LESSON_3_CONTENT: GapTextExerciseContent = {
    textInstruction: LESSON_3_INSTRUCTION,
    paragraphs: [
        `While many people {[g1|1. associate]} the day after Christmas with massive sales, the historical roots of Boxing Day {[g2|2. be]} all about community and giving. Interestingly, Russia {[g3|3. have]} a very similar tradition, though it {[g4|4. look]} a bit different.`,
        `We call this period Svyatki. Just as lords gave boxes to servants in Victorian England, Russian villagers shared food and warmth. In the past, carolers {[g5|5. walk]} from house to house in the freezing cold. They {[g6|6. sing]} cheerful songs and {[g7|7. wish]} families prosperity, and generous hosts {[g8|8. reward]} them with homemade pies and coins.`,
        `Today, this beautiful custom {[g9|9. survive]} the test of time and {[g10|10. keep]} its original spirit alive. Unlike the commercialized modern Boxing Day, our tradition {[g11|11. focus]} on genuine connection. These days, more and more young people {[g12|12. revive]} Kolyadki in cities, organizing festive flash mobs.`,
        `Whereas Boxing Day {[g13|13. be]} a single public holiday, Svyatki {[g14|14. stretch]} for weeks, culminating in the unique "Old New Year". Ultimately, both traditions serve the same heartwarming purpose.`,
    ],
};

export const LESSON_3_GAPS: GapItem[] = [
    // Present Simple (пропуски 1–4).
    { id: 'g1', kind: GapKind.VERB, answers: ['associate'] },
    { id: 'g2', kind: GapKind.VERB, answers: ['are'] },
    { id: 'g3', kind: GapKind.VERB, answers: ['has'] },
    { id: 'g4', kind: GapKind.VERB, answers: ['looks'] },

    // Прошлые регулярные действия (пропуски 5–8): Past Simple, used to или would.
    { id: 'g5', kind: GapKind.VERB, answers: ['walked', 'used to walk', 'would walk'] },
    { id: 'g6', kind: GapKind.VERB, answers: ['sang', 'used to sing', 'would sing'] },
    { id: 'g7', kind: GapKind.VERB, answers: ['wished', 'used to wish', 'would wish'] },
    { id: 'g8', kind: GapKind.VERB, answers: ['rewarded', 'used to reward', 'would reward'] },

    // Present Perfect (пропуски 9–10).
    { id: 'g9', kind: GapKind.VERB, answers: ['has survived'] },
    { id: 'g10', kind: GapKind.VERB, answers: ['has kept'] },

    // Present Simple, Present Continuous (пропуски 11–12).
    { id: 'g11', kind: GapKind.VERB, answers: ['focuses'] },
    { id: 'g12', kind: GapKind.VERB, answers: ['are reviving'] },

    // Пропуск 13 — Present Simple («is»); пропуск 14 — Svyatki как название
    // традиции: принимаем и единственное, и множественное число.
    { id: 'g13', kind: GapKind.VERB, answers: ['is'] },
    { id: 'g14', kind: GapKind.VERB, answers: ['stretches', 'stretch'] },
];

// Финальный Speaking урока: вопросы для обсуждения зимних праздников и традиций
// (Follow-up не добавлялся).
export const LESSON_3_SPEAKING_QUESTIONS: SpeakingQuestionGroup[] = [
    {
        id: 'sq1',
        question: 'What is your favourite winter holiday or tradition, and why?',
    },
    {
        id: 'sq2',
        question: 'How do people in your country usually spend the period right after the main winter celebration?',
    },
    {
        id: 'sq3',
        question: 'Are there any old customs or rituals that your family still tries to keep alive?',
    },
    {
        id: 'sq4',
        question: 'What traditional winter activities do you think are worth preserving for future generations?',
    },
    {
        id: 'sq5',
        question: 'Do you think the spirit of giving is still important during modern winter holidays? Why or why not?',
    },
    {
        id: 'sq6',
        question: 'How did people help each other or share with those in need during winter celebrations in the past?',
    },
    {
        id: 'sq7',
        question: 'What is more valuable to you: receiving expensive material gifts or sharing time and simple things with your community?',
    },
    {
        id: 'sq8',
        question: 'Can you think of any historical examples or stories that show true generosity during winter?',
    },
    {
        id: 'sq9',
        question: 'Some people say that winter holidays have become too focused on shopping and money. Do you agree?',
    },
    {
        id: 'sq10',
        question: 'How have winter celebrations changed compared to how they were 100 years ago?',
    },
    {
        id: 'sq11',
        question: 'What are the advantages and disadvantages of modern post-holiday activities?',
    },
    {
        id: 'sq12',
        question: 'If you could choose how to spend the week after the main winter holiday, what would you prefer to do and why?',
    },
    {
        id: 'sq13',
        question: 'Have you ever participated in any traditional winter events or festivals recently?',
    },
    {
        id: 'sq14',
        question: 'Do you think young people today are interested in learning about historical winter customs?',
    },
    {
        id: 'sq15',
        question: 'How can schools or communities encourage teenagers to keep old traditions alive?',
    },
    {
        id: 'sq16',
        question: 'What role does music or singing play in winter celebrations in your country?',
    },
    {
        id: 'sq17',
        question: 'Do you prefer celebrating holidays in a big group or in a small circle of close people? Why?',
    },
    {
        id: 'sq18',
        question: 'What winter traditions from other countries would you like to learn more about?',
    },
    {
        id: 'sq19',
        question: 'How do you usually feel in the first days after the main winter holiday — tired, relaxed, or maybe a bit empty?',
    },
    {
        id: 'sq20',
        question: 'Is there any traditional food or dish that is specifically associated with winter holidays in your family?',
    },
    {
        id: 'sq21',
        question: 'What would you change about the way people celebrate winter holidays today?',
    },
    {
        id: 'sq22',
        question: 'Do you think it is important for teenagers to know the history behind popular holidays?',
    },
    {
        id: 'sq23',
        question: 'How do people in your region usually show kindness to strangers or neighbours during the festive season?',
    },
    {
        id: 'sq24',
        question: 'What is the most memorable winter celebration you have ever taken part in?',
    },
    {
        id: 'sq25',
        question: 'If you could bring back one old winter tradition, which one would it be and why?',
    },
];
