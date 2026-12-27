import { useQuery } from '@tanstack/react-query';

import { AuthService } from '@/auth/services/AuthService.ts';
import { LessonStudentWorksService } from '@/lesson/services';
import type { ReportsAssignmentResponse } from '@/reports/types';

export interface UseLessonStudentWorksResult {
    /** Работы ученика по заданиям урока; null, пока грузятся. */
    works: ReportsAssignmentResponse[] | null;
    /** Идёт загрузка (только у ученика; учителю список работ не нужен). */
    isLoading: boolean;
}

/** Работы ученика по заданиям урока — GET /student/work?taskIds=… (только ученику,
 *  у учителя запрос не отправляется). По заданию активна не более одной работы:
 *  бэк держит частичный уникальный индекс по паре «ученик × задание». */
export function useLessonStudentWorks(taskIds: number[]): UseLessonStudentWorksResult {
    const isTeacher = AuthService.hasTeacherAccess();

    const query = useQuery({
        queryKey: ['lesson', 'student-works', taskIds],
        queryFn: () => LessonStudentWorksService.getWorksByTaskIds(taskIds),
        enabled: !isTeacher && taskIds.length > 0,
        staleTime: 0,
        retry: false,
    });

    return {
        works: query.data?.content ?? null,
        isLoading: !isTeacher && query.isPending,
    };
}
