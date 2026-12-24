import type { AudioUrlCheckStatus } from '@/shared/types';
import type { GapFillHintsMode, TaskAudioSource } from '@/task/types';

/** Пропсы блока пунктов gap fill: режим подсказок + textarea предложений/ответов/банка/пояснений. */
export interface TaskGapFillFieldsProps {
    /** Режим подсказок: банк слов отдельным списком или подсказка в скобках в тексте. */
    mode: GapFillHintsMode;
    /** Предложения с пропуском ___ — по одному на строку. */
    sentences: string;
    /** Ответы — по одному на строку, 1:1 к предложениям. */
    answers: string;
    /** Банк слов через запятую (только в режиме word_bank). */
    wordBank: string;
    /** Пояснения — по одному на строку, 1:1 к предложениям, необязательное поле. */
    explanations: string;
    sentencesError?: string;
    answersError?: string;
    wordBankError?: string;
    explanationsError?: string;
    /** Пункты заблокированы (задание уже назначено или решено). */
    disabled?: boolean;
    onModeChange: (mode: GapFillHintsMode) => void;
    onSentencesChange: (value: string) => void;
    onAnswersChange: (value: string) => void;
    onWordBankChange: (value: string) => void;
    onExplanationsChange: (value: string) => void;
}

/** Пропсы блока вопросов устного «Диалог-расспроса» (speaking_questions): textarea, по одному вопросу на строку. */
export interface TaskSpeakingQuestionsFieldsProps {
    /** Вопросы по одному на строку (как утверждения matching). */
    value: string;
    onChange: (value: string) => void;
    error?: string;
    /** Вопросы заблокированы (задание уже назначено или решено). */
    disabled?: boolean;
}

/** Пропсы блока материала устного «Интервью» (speaking_interview): аудио + обязательная расшифровка записи. */
export interface TaskSpeakingInterviewFieldsProps {
    audioUrl: string;
    audioSource: TaskAudioSource;
    audioUploading: boolean;
    /** Расшифровка записи (tasks.context.transcript, HTML) — обязательна, редактируется всегда. */
    transcript: string;
    /** Ошибка аудио (не воспроизводится / не выбрано). */
    audioError?: string;
    audioCheckStatus?: AudioUrlCheckStatus;
    transcriptError?: string;
    disabled?: boolean;
    onAudioUrlChange: (url: string) => void;
    onAudioSourceChange: (source: TaskAudioSource) => void;
    onAudioUploadingChange: (uploading: boolean) => void;
    onAudioRemove: () => void;
    onTranscriptChange: (transcript: string) => void;
}

/** Пропсы блока материала устного «Монолога» (speaking_monologue): rich-описание + картинки (по format_rules). */
export interface TaskSpeakingMonologueFieldsProps {
    /** Описание задания (tasks.context.description, HTML из rich-text редактора) — обязательное поле. */
    description: string;
    /** Картинки (tasks.context.imageUrls) — канонические URL загруженных файлов; у ЕГЭ ровно 2. */
    imageUrls: string[];
    /** Сколько картинок ровно требуется (format_rules.images.count); 0 — количество не задано. */
    imagesCount: number;
    /** Картинки требуются механикой (format_rules.images.required). */
    imagesRequired: boolean;
    descriptionError?: string;
    imagesError?: string;
    disabled?: boolean;
    onDescriptionChange: (html: string) => void;
    /** Картинка по слоту загружена/заменена (url = /image/files/{publicId}). */
    onImageUploaded: (slot: number, url: string) => void;
    /** Картинка по слоту убрана из поля. */
    onImageRemoved: (slot: number) => void;
    /** Пока грузится хоть одна картинка, форму нельзя отправлять. */
    onUploadingChange: (uploading: boolean) => void;
}

/** Пропсы блока текста задания механик manual_text (чтение вслух, личное письмо): обычная textarea. */
export interface TaskManualTextFieldsProps {
    /** Текст задания (tasks.context.description) — обычный текст, обязательное поле. */
    value: string;
    error?: string;
    /** Вопросы/материал заблокированы (задание уже назначено или решено). */
    disabled?: boolean;
    /** Лейбл поля («Текст задания» / «Письмо друга»). */
    label?: string;
    placeholder?: string;
    onChange: (value: string) => void;
}

/** Пропсы блока материала эссе (essay): два варианта — таблица и график. */
export interface TaskEssayFieldsProps {
    /** Описание варианта «Таблица» (tasks.context.tableDescription) — обычный текст. */
    tableDescription: string;
    /** Описание варианта «График» (tasks.context.chartDescription) — обычный текст. */
    chartDescription: string;
    /** Картинки [таблица, график] (tasks.context.imageUrls) — канонические URL загруженных файлов. */
    imageUrls: string[];
    descriptionsError?: string;
    imagesError?: string;
    disabled?: boolean;
    onTableDescriptionChange: (value: string) => void;
    onChartDescriptionChange: (value: string) => void;
    /** Картинка по слоту загружена/заменена (0 — таблица, 1 — график). */
    onImageUploaded: (slot: number, url: string) => void;
    /** Картинка по слоту убрана из поля. */
    onImageRemoved: (slot: number) => void;
    /** Пока грузится хоть одна картинка, форму нельзя отправлять. */
    onUploadingChange: (uploading: boolean) => void;
}
