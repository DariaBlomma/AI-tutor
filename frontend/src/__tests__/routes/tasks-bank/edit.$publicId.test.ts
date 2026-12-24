// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth/services/AuthService', () => ({
    AuthService: {
        ensureSession: vi.fn(),
        hasTeacherAccess: vi.fn(),
    },
}));

import { Route } from '@/routes/tasks-bank/edit.$publicId';
import { AuthService } from '@/auth/services/AuthService';

// Тип лоадера в TanStack — объединение RouteLoaderFn | RouteLoaderObject: приводим к вызываемой функции.
const loader = Route.options.loader as unknown as () => Promise<unknown>;

describe('tasks-bank edit loader', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('redirects to login when session cannot be ensured', async () => {
        vi.mocked(AuthService.ensureSession).mockResolvedValue(false);

        await expect(loader()).rejects.toMatchObject({ options: { to: '/auth/login' } });
    });

    it('redirects non-teacher to home', async () => {
        vi.mocked(AuthService.ensureSession).mockResolvedValue(true);
        vi.mocked(AuthService.hasTeacherAccess).mockReturnValue(false);

        await expect(loader()).rejects.toMatchObject({ options: { to: '/' } });
    });

    it('resolves for a teacher with a valid session', async () => {
        vi.mocked(AuthService.ensureSession).mockResolvedValue(true);
        vi.mocked(AuthService.hasTeacherAccess).mockReturnValue(true);

        await expect(loader()).resolves.toBeUndefined();
    });
});
