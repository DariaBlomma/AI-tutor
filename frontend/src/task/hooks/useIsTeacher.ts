import { AuthService } from '@/auth/services/AuthService';

/** Возвращает true, если текущий пользователь имеет учительский доступ (TEACHER или ADMIN). */
export function useIsTeacher(): boolean {
    return AuthService.hasTeacherAccess();
}
