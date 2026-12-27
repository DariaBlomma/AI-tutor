import { createFileRoute } from '@tanstack/react-router';
import { StudentWorkExecutionView } from '@/student/ui/views/StudentWorkExecutionView/StudentWorkExecutionView.tsx';
import { AuthService } from '@/auth/services/AuthService';
import { parseLessonFromSearch } from '@/lesson/utils';

// ?from=<lessonId> — возврат «к уроку»: карточка урока передаёт слаг, редирект
// «выполнение → отчёт» сохраняет его, отчёт показывает «Вернуться к уроку».
export const Route = createFileRoute('/student/work/$workId/execution')({
    loader: async ({ params }) => {
        const role = AuthService.getUserRole();
        if (role !== 'STUDENT') {
            throw new Error('Доступ запрещён');
        }
        const workId = Number(params.workId);
        if (isNaN(workId)) {
            throw new Error('Некорректный ID работы');
        }
        return { workId };
    },
    validateSearch: (search: Record<string, unknown>) => ({
        from: parseLessonFromSearch(search.from),
    }),
    component: StudentWorkExecutionRoute,
});

function StudentWorkExecutionRoute() {
    const { workId } = Route.useParams();
    return <StudentWorkExecutionView workId={workId} />;
}
