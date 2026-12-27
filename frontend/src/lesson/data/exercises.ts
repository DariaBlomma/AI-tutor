import { TenseAspect, TenseAxis } from '@/grammar/types';
import type { TenseCellPosition, TenseSentence } from '@/grammar/types';

// Задание 1 урока «All tenses / Present Simple»: распределить предложения
// по ячейкам таблицы, определив по смыслу, какое это настоящее время.

/** Краткая инструкция к заданию (на английском, по решению пользователя). */
export const LESSON_1_INSTRUCTION =
    'Drag each sentence into the correct cell. Decide by meaning which present tense it is.';

/** Предложения задания. emphasis — решающая часть сложного предложения (жирным);
 *  у простых предложений выделения нет: сигнал времени — всё предложение. */
export const LESSON_1_TENSES_SENTENCES: TenseSentence[] = [
    { id: 's1', text: 'Поезд до столицы отправляется с этого вокзала каждый день в восемь утра.' },
    { id: 's2', text: 'Мой брат обычно читает научно-популярные статьи перед сном.' },
    { id: 's3', text: 'Вода закипает при ста градусах по Цельсию.' },
    { id: 's4', text: 'Посмотри в окно, дети играют в футбол во дворе прямо сейчас.', emphasis: 'играют в футбол во дворе прямо сейчас' },
    { id: 's5', text: 'В этом месяце я временно работаю из дома, пока ремонтируют основной офис.', emphasis: 'временно работаю из дома' },
    { id: 's6', text: 'Мы сейчас активно готовимся к финальному экзамену по математике.' },
    { id: 's7', text: 'Я только что закончил писать это эссе, поэтому теперь могу немного отдохнуть.', emphasis: 'только что закончил писать это эссе' },
    { id: 's8', text: 'Она уже три раза посещала эту художественную галерею в этом году.' },
    { id: 's9', text: 'Он работает над своим исследовательским проектом с самого начала учебного семестра.' },
    { id: 's10', text: 'Мы изучаем этот сложный грамматический материал уже в течение двух месяцев.' },
];

/** Правильные ячейки: Present Simple — s1–s3, Present Continuous — s4–s6,
 *  Present Perfect — s7–s8, Present Perfect Continuous — s9–s10. */
export const LESSON_1_TENSES_ANSWERS: Record<string, TenseCellPosition> = {
    s1: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE },
    s2: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE },
    s3: { axis: TenseAxis.PRESENT, aspect: TenseAspect.SIMPLE },
    s4: { axis: TenseAxis.PRESENT, aspect: TenseAspect.CONTINUOUS },
    s5: { axis: TenseAxis.PRESENT, aspect: TenseAspect.CONTINUOUS },
    s6: { axis: TenseAxis.PRESENT, aspect: TenseAspect.CONTINUOUS },
    s7: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT },
    s8: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT },
    s9: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT_CONTINUOUS },
    s10: { axis: TenseAxis.PRESENT, aspect: TenseAspect.PERFECT_CONTINUOUS },
};
