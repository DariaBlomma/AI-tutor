import { createFileRoute } from '@tanstack/react-router';
import { SpeakingReviewView } from '@/speaking/ui/views/SpeakingReviewView/SpeakingReviewView.tsx';
import { AuthService } from '@/auth/services/AuthService';

// Проверка устной работы учителем (Этап 1 устной части ЕГЭ).
// guard как у учительского отчёта; studentId в пути — для единообразия с отчётом.
export const Route = createFileRoute('/teacher/students/$studentId/work/$workId/review')({
    loader: async ({ params }) => {
        if (!AuthService.hasTeacherAccess()) {
            throw new Error('Доступ запрещён');
        }
        const studentId = Number(params.studentId);
        const workId = Number(params.workId);
        if (isNaN(studentId) || isNaN(workId)) {
            throw new Error('Некорректный ID');
        }
        return { studentId, workId };
    },
    component: TeacherStudentWorkReviewRoute,
});

function TeacherStudentWorkReviewRoute() {
    const { studentId, workId } = Route.useLoaderData();
    return <SpeakingReviewView workId={workId} studentId={studentId} />;
}
