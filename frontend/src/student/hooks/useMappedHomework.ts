import { useMemo } from 'react';
import type { ReportsAssignmentResponse } from '@/reports/types';
import type { StudentWorkCard } from '@/student/types/models/studentWorkCard';
import { mapToStudentWorkCard } from '@/student/utils/dashboardUtils.ts';

/**
 * Маппит ReportsAssignmentResponse[] → StudentWorkCard[].
 * Используется на странице ДЗ для унификации данных с дашбордом.
 */
export function useMappedHomework(works: ReportsAssignmentResponse[]): StudentWorkCard[] {
    return useMemo(
        () => works.map(mapToStudentWorkCard),
        [works],
    );
}
