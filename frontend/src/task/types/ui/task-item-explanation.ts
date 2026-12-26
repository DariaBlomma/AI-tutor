/** Пропсы блока «Пояснение» к пункту задания (TaskItemExplanation). */
export interface TaskItemExplanationProps {
    /** JSON-специфика пункта (task_items.data): текст берётся из data.explanation. */
    data: string | null;
}
