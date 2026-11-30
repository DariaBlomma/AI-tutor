import { AuthService } from '@/auth/services/AuthService';
import { ReportsStudentTasks } from '@/reports/ui/widgets/ReportsStudentTasks/ReportsStudentTasks';
import { ReportsTeacherTasks } from '@/reports/ui/widgets/ReportsTeacherTasks/ReportsTeacherTasks';

/** Вкладка «Отчёты/ДЗ»: для учителя — отчёты по ученику, для ученика — свои задания. */
export function ReportsTaskView() {
    const isTeacher = AuthService.hasTeacherAccess();
    return isTeacher ? <ReportsTeacherTasks /> : <ReportsStudentTasks />;
}
