// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/auth/services/AuthService', () => ({
    AuthService: {
        ensureSession: vi.fn().mockResolvedValue(true),
        hasTeacherAccess: vi.fn().mockReturnValue(true),
        getUserRole: vi.fn().mockReturnValue('TEACHER'),
        getUserId: vi.fn().mockReturnValue(1),
    },
}));

import { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';
import { parseStudentSearchParam } from '@/reports/utils/parseStudentSearchParam';

/**
 * Семантика URL-фильтра ученика на /reports: navigate с search-функцией (как в
 * useTeacherReportsTaskView.handleStudentChange) должен обновлять search на текущем роуте,
 * а validateSearch — корректно парсить прямую ссылку ?student=N.
 */
describe('reports route student search param', () => {
    it('validateSearch парсит ?student=N', async () => {
        const router = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/reports?student=5'] }),
            context: { queryClient: new QueryClient() },
        });
        await router.load();

        expect(router.state.location.search.student).toBe(5);
        expect(parseStudentSearchParam('5')).toBe(5);
    });

    it('navigate с объектным search обновляет student на текущем роуте /reports', async () => {
        const router = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/reports'] }),
            context: { queryClient: new QueryClient() },
        });
        await router.load();

        // Тот же вызов, что в handleStudentChange (учитель выбирает ученика id=5).
        await router.navigate({
            to: '/reports',
            search: { student: 5 },
        });

        expect(router.state.location.pathname).toBe('/reports');
        expect(router.state.location.search.student).toBe(5);
    });

    it('объектный search применяется и при переходе с другого пути (как «К отчётам»)', async () => {
        const router = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/'] }),
            context: { queryClient: new QueryClient() },
        });
        await router.load();

        await router.navigate({
            to: '/reports',
            search: { student: 5 },
        });

        expect(router.state.location.pathname).toBe('/reports');
        expect(router.state.location.search.student).toBe(5);
    });

    it('сброс ученика убирает параметр из URL', async () => {
        const router = createRouter({
            routeTree,
            history: createMemoryHistory({ initialEntries: ['/reports?student=5'] }),
            context: { queryClient: new QueryClient() },
        });
        await router.load();

        await router.navigate({
            to: '/reports',
            search: { student: undefined },
        });

        expect(router.state.location.search.student).toBeUndefined();
    });
});
