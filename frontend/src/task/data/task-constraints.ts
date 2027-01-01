import type { TaskMechanic } from '@/task/types';

// Максимумы, зеркалящие валидацию бэка (TaskCreateRequest / TaskContentValidator).
export const TASK_NAME_MAX_LENGTH = 200;
export const INSTRUCTION_MAX_LENGTH = 1000; // tasks.instruction @Size(max=1000)
export const ANSWER_MAX_LENGTH = 200;
export const REF_NAME_MAX_LENGTH = 100; // topics/task-types name @Size(max=100)
export const TASK_SOURCE_MAX_LENGTH = 255; // tasks.source @Size(max=255)
export const TASK_SOURCE_URL_MAX_LENGTH = 1024; // tasks.source_url @Size(max=1024)

// Маркер пропуска в prompt для WORD_FORMATION/GAP_FILL.
export const GAP_MARK = '___';

// Механики, для которых бэк требует tasks.context с текстом (validateContext).
export const TEXT_REQUIRED_MECHANICS: TaskMechanic[] = ['TFNS', 'MATCHING'];
