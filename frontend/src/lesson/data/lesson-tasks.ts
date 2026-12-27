// Задания банка, входящие в урок 1 (Part 2. Present Simple — три грамматических упражнения).
// Id заданий различаются между окружениями: банки дева и прода наполняются отдельно,
// поэтому храним маппинг по окружениям; выбор — по import.meta.env.PROD (см. getTaskIdsForEnvironment).
export const LESSON_1_TASK_IDS: Record<'dev' | 'prod', number[]> = {
    dev: [2, 4, 5],
    prod: [19, 20, 21],
};
