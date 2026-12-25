export interface TextSectionProps {
    text: string;
    onTextChange: (value: string) => void;
    required: boolean;
    error?: string;
    disabled?: boolean;
}
