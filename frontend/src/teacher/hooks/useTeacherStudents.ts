import { useQuery } from '@tanstack/react-query';
import { TeacherStudentsService } from '@/teacher/services';
import type { StudentBrief } from '@/student/types/models';

export interface UseTeacherStudentsResult {
    students: StudentBrief[];
    isLoading: boolean;
    isError: boolean;
    error: Error | null;
}

/** Список учеников учителя для дропдауна (кэш 5 минут). */
export function useTeacherStudents(): UseTeacherStudentsResult {
    const { data, isLoading, isError, error } = useQuery({
        queryKey: ['teacher-students'],
        queryFn: () => TeacherStudentsService.getMyStudents(),
        staleTime: 5 * 60 * 1000,
    });

    return {
        students: data ?? [],
        isLoading,
        isError,
        error,
    };
}
