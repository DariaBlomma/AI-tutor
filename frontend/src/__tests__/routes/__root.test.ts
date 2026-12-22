// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/auth/services/AuthService', () => ({
    AuthService: {
        ensureSession: vi.fn(),
    },
}));

import { Route } from '@/routes/__root';
import { AuthService } from '@/auth/services/AuthService';

// Тип лоадера в TanStack — объединение RouteLoaderFn | RouteLoaderObject: приводим к вызываемой функции.
const loader = Route.options.loader as unknown as () => Promise<unknown>;

describe('__root loader', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        window.history.pushState({}, '', '/');
    });

    it('redirects to login when session cannot be ensured', async () => {
        vi.mocked(AuthService.ensureSession).mockResolvedValue(false);

        await expect(loader()).rejects.toMatchObject({ options: { to: '/auth/login' } });
    });

    it('redirects authenticated user away from auth pages to home', async () => {
        window.history.pushState({}, '', '/auth/login');
        vi.mocked(AuthService.ensureSession).mockResolvedValue(true);

        await expect(loader()).rejects.toMatchObject({ options: { to: '/' } });
    });

    it('resolves for authenticated user on a regular page', async () => {
        vi.mocked(AuthService.ensureSession).mockResolvedValue(true);

        // Лоадер корневого роута возвращает пустой контекст (return {}).
        await expect(loader()).resolves.toStrictEqual({});
    });
});
