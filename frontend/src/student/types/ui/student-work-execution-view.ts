import type { UseWorkRecordingParams } from '@/student/types/models';

export interface WorkExecutionViewProps {
    workId: string;
}

/** Пропсы панели записи устного ответа — параметры хука useWorkRecording. */
export type StudentRecordingPanelProps = UseWorkRecordingParams;
