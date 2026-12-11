import type { CefrLevel, ExamType, GrammarType, TaskMechanics, Topic } from '@/task/types';

export interface TaskPreviewChipsProps {
    /** Уровни CEFR задания (пусто = не указаны). */
    levels?: CefrLevel[] | null;
    /** Тип экзамена (OGE/EGE, nullable = не указан). */
    examType?: ExamType | null;
    /** Грамматические типы задания (task_types). */
    grammarTypes: GrammarType[];
    /** Темы задания. */
    topics: Topic[];
    /** Механика задания (TaskMechanics) — чип вверху карточки. */
    mechanics?: TaskMechanics | null;
    /** Смешанное ли задание (несколько грамматических типов) — жёлтый чип «Mixed». */
    isMixed: boolean;
    /** Названия курсов (до 3 штук) для отображения чипами. */
    courseNames?: string[];
}
