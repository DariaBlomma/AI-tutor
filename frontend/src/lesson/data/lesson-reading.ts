import { GapKind } from '@/grammar/types';
import type { GapItem, GapTextExerciseContent, WordBankEntry } from '@/grammar/types';
import type { SpeakingQuestionGroup } from '@/lesson/types';

// Part 3 урока «All tenses / Present Simple»: текст «The Great New Year Rush»
// с пропусками двух типов (слова из банка 1–11, глаголы Present Simple 1–30)
// и вопросы для обсуждения (Speaking). Правильные ответы — только для кода
// и валидации, в интерфейс не выводятся (решение пользователя). Абзацы хранятся с маркерами {[gapId|подсказка]}.

export const LESSON_1_READING_CONTENT: GapTextExerciseContent = {
    bankInstruction: 'Fill the gaps (1–11) with the suitable words from the bank below. Each word is used once.',
    textInstruction: 'Put the verbs in brackets into the correct Present Simple form (pay attention to the 3rd person singular and negatives!).',
    paragraphs: [
        `December {[v1|1. arrive]}, and suddenly everything {[v2|2. change]}. It {[v3|3. feel]} like the whole city {[v4|4. press]} a "fast forward" button. People {[v5|5. walk]} faster, {[v6|6. smile]} more, and {[v7|7. start]} talking about the holidays. For us, the preparation {[v8|8. not / start]} with cleaning or cooking. It {[v9|9. start]} with a serious family meeting. We {[v10|10. sit]} down with a cup of hot tea and {[v11|11. try]} to remember the details of last year. "Did we buy a real tree or an {[b1|1]} one?" "Who {[v12|12. be]} in charge of the music playlist this time?" It is a funny ritual, and it always {[v13|13. end]} with the same confident conclusion: this year, we do everything perfectly. (Spoiler: we never do).`,
        `It all {[v14|14. start]} with the Christmas tree. Every year we {[v15|15. say]}, "Let's buy new, modern {[b2|2]} this time!" But in the end, we {[v16|16. use]} the same old boxes. Untangling the {[b3|3]} {[v17|17. take]} about three hours, two cups of coffee, and a lot of patience. My favorite decoration is a slightly broken glass star. It {[v18|18. not / hang]} perfectly straight, but we say it has "character."`,
        `Then {[v19|19. come]} the food. We usually {[v20|20. plan]} to cook a mountain of Olivier salad (it’s a must!) and bake a chocolate cake. I also {[v21|21. try]} a new recipe for the main dish. Will it be a culinary {[b4|4]} or a total {[b5|5]}? We will see. Right now, the kitchen already {[v22|22. smell]} like garlic, onions, and hope.`,
        `And then, the 31st of December {[v23|23. arrive]}. This is the time for the classic {[b6|6]}. We suddenly {[v24|24. realize]} we always {[v25|25. forget]} the most important {[b7|7]}: a can of green peas! We {[v26|26. run]} to the store like crazy people to grab the last {[b8|8]} like mayonnaise and a pack of "Ural" dumplings, just in case our cooking fails.`,
        `Finally, when the tree {[v27|27. shine]} and the fridge {[v28|28. be]} full, we {[v29|29. sit]} down to write our New Year's {[b9|9]}. We usually {[v30|30. write]} something very ambitious: "Learn a new language," "go to the gym three times a week," "save money." We know we will probably forget about the gym by February, but it is a nice ritual. Our main plan, however, is always the same: to be healthy, to laugh a lot, and to spend more time together. The {[b10|10]} of the coming year is always exciting. The midnight toast with family is the true {[b11|11]} of the evening. Everything else is just a detail.`,
    ],
};

export const LESSON_1_READING_BANK: WordBankEntry[] = [
    { id: 'b1', word: 'artificial', translation: 'искусственный' },
    { id: 'b2', word: 'decorations', translation: 'украшения' },
    { id: 'b3', word: 'fairy lights', translation: 'гирлянды' },
    { id: 'b4', word: 'masterpiece', translation: 'шедевр' },
    { id: 'b5', word: 'disaster', translation: 'катастрофа' },
    { id: 'b6', word: 'panic', translation: 'паника' },
    { id: 'b7', word: 'ingredients', translation: 'ингредиенты' },
    { id: 'b8', word: 'essentials', translation: 'предметы первой необходимости' },
    { id: 'b9', word: 'resolutions', translation: 'новогодние обещания' },
    { id: 'b10', word: 'anticipation', translation: 'предвкушение' },
    { id: 'b11', word: 'highlight', translation: 'кульминация' },
];

export const LESSON_1_READING_GAPS: GapItem[] = [
    // Part 1: слова из банка (каждое используется один раз).
    { id: 'b1', kind: GapKind.BANK, answers: ['artificial'] },
    { id: 'b2', kind: GapKind.BANK, answers: ['decorations'] },
    { id: 'b3', kind: GapKind.BANK, answers: ['fairy lights'] },
    { id: 'b4', kind: GapKind.BANK, answers: ['masterpiece'] },
    { id: 'b5', kind: GapKind.BANK, answers: ['disaster'] },
    { id: 'b6', kind: GapKind.BANK, answers: ['panic'] },
    { id: 'b7', kind: GapKind.BANK, answers: ['ingredients'] },
    { id: 'b8', kind: GapKind.BANK, answers: ['essentials'] },
    { id: 'b9', kind: GapKind.BANK, answers: ['resolutions'] },
    { id: 'b10', kind: GapKind.BANK, answers: ['anticipation'] },
    { id: 'b11', kind: GapKind.BANK, answers: ['highlight'] },

    // Part 2: глаголы Present Simple (отрицания — в двух написаниях).
    { id: 'v1', kind: GapKind.VERB, answers: ['arrives'] },
    { id: 'v2', kind: GapKind.VERB, answers: ['changes'] },
    { id: 'v3', kind: GapKind.VERB, answers: ['feels'] },
    { id: 'v4', kind: GapKind.VERB, answers: ['presses'] },
    { id: 'v5', kind: GapKind.VERB, answers: ['walk'] },
    { id: 'v6', kind: GapKind.VERB, answers: ['smile'] },
    { id: 'v7', kind: GapKind.VERB, answers: ['start'] },
    { id: 'v8', kind: GapKind.VERB, answers: ['does not start', "doesn't start"] },
    { id: 'v9', kind: GapKind.VERB, answers: ['starts'] },
    { id: 'v10', kind: GapKind.VERB, answers: ['sit'] },
    { id: 'v11', kind: GapKind.VERB, answers: ['try'] },
    { id: 'v12', kind: GapKind.VERB, answers: ['is'] },
    { id: 'v13', kind: GapKind.VERB, answers: ['ends'] },
    { id: 'v14', kind: GapKind.VERB, answers: ['starts'] },
    { id: 'v15', kind: GapKind.VERB, answers: ['say'] },
    { id: 'v16', kind: GapKind.VERB, answers: ['use'] },
    { id: 'v17', kind: GapKind.VERB, answers: ['takes'] },
    { id: 'v18', kind: GapKind.VERB, answers: ['does not hang', "doesn't hang"] },
    { id: 'v19', kind: GapKind.VERB, answers: ['comes'] },
    { id: 'v20', kind: GapKind.VERB, answers: ['plan'] },
    { id: 'v21', kind: GapKind.VERB, answers: ['try'] },
    { id: 'v22', kind: GapKind.VERB, answers: ['smells'] },
    { id: 'v23', kind: GapKind.VERB, answers: ['arrives'] },
    { id: 'v24', kind: GapKind.VERB, answers: ['realize'] },
    { id: 'v25', kind: GapKind.VERB, answers: ['forget'] },
    { id: 'v26', kind: GapKind.VERB, answers: ['run'] },
    { id: 'v27', kind: GapKind.VERB, answers: ['shines'] },
    { id: 'v28', kind: GapKind.VERB, answers: ['is'] },
    { id: 'v29', kind: GapKind.VERB, answers: ['sit'] },
    { id: 'v30', kind: GapKind.VERB, answers: ['write'] },
];

/** Вопросы для обсуждения (Speaking) — Follow-up идёт после основного вопроса. */
export const LESSON_1_SPEAKING_QUESTIONS: SpeakingQuestionGroup[] = [
    {
        id: 'sq1',
        question: `Do you have any funny family traditions when you decorate the house? Who usually hangs the fairy lights and the tinsel? Do you put window lights on your windows?`,
        followUp: `Who buys the decorations? Who chooses the music? Who cooks the food?`,
    },
    {
        id: 'sq2',
        question: `What does your New Year's tree look like? Do you prefer a real or an artificial one? Do you have any special decorations (like baubles or ornaments) that you use every year?`,
        followUp: `Is there any decoration that has a funny story behind it?`,
    },
    {
        id: 'sq3',
        question: `What do you usually forget to buy on the 31st of December? Do you ever have a culinary disaster instead of a masterpiece? What is your backup plan?`,
        followUp: `What are the must-have dishes on your table? Do you cook Olivier salad?`,
    },
    {
        id: 'sq4',
        question: `What New Year's resolutions do you usually make? Do you often forget about them by February?`,
        followUp: `What is a realistic resolution that you can actually achieve?`,
    },
    {
        id: 'sq5',
        question: `What is the true highlight of the New Year for you? Is it the midnight toast, the food, the gifts, or just the anticipation of something magical? What do you look forward to most in the coming year?`,
        followUp: `What makes the evening truly special — the atmosphere or the people around you?`,
    },
];
