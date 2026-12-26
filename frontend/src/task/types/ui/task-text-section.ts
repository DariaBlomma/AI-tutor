/** Пропсы блока «Текст» — материал задания TFNS/MATCHING (tasks.context, type=TEXT). */
export interface TaskTextSectionProps {
    /** Rich-текст материала (HTML из BaseRichTextEditor; у старых данных — чистый текст с \n). */
    text: string;
    onTextChange: (value: string) => void;
    error?: string;
    /** Текст заблокирован (задание уже назначено или решено). */
    disabled?: boolean;
}
