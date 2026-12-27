import type { CefrLevel } from '@/shared/data';
import type { ExamType, GrammarType, TaskMechanic, Topic } from '@/task/types';

export interface TaskPreviewChipsProps {
    /** Уровни CEFR задания (пусто = не указаны). */
    levels?: CefrLevel[] | null;
    /** Тип экзамена (OGE/EGE, nullable = не указан). */
    examType?: ExamType | null;
    /** Грамматические типы задания (task_types). */
    grammarTypes: GrammarType[];
    /** Темы задания. */
    topics: Topic[];
    /** Механика задания (TaskMechanic) — чип вверху карточки. */
    mechanic?: TaskMechanic | null;
    /** Имя экзамен-механики из каталога — для подписи чипа MATCHING («1. Аудирование»). */
    examMechanicName?: string | null;
    /** Смешанное ли задание (несколько грамматических типов) — жёлтый чип «Mixed». */
    isMixed: boolean;
    /** Названия курсов (до 3 штук) для отображения чипами. */
    courseNames?: string[];
}
