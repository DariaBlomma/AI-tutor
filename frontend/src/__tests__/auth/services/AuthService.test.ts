// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { authApiMock } = vi.hoisted(() => ({
    // Мок чистого authApi-клиента: AuthService создаёт его через axios.create при импорте модуля.
    authApiMock: { post: vi.fn() },
}));

vi.mock('axios', () => ({
    default: { create: vi.fn(() => authApiMock) },
}));

import { AuthService } from '@/auth/services/AuthService';
import {
    FAKE_SESSION_KEYS,
    fakePastExp,
    fakePastExpires,
    fakeFutureExp,
    makeFakeAuthResponse,
    makeFakeJwt,
    seedFakeSession,
} from '@/__tests__/fakeData';

describe('getAccessToken', () => {
    beforeEach(() => {
        localStorage.clear();
        authApiMock.post.mockClear();
    });

    it('returns access token synced from storage even when memory is empty', () => {
        const { access } = seedFakeSession();

        expect(AuthService.getAccessToken()).toBe(access);
    });

    it('returns fresh token after refresh persisted it to storage', async () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        const response = makeFakeAuthResponse();
        authApiMock.post.mockResolvedValue({ data: response });

        await expect(AuthService.refreshToken()).resolves.toBe(true);
        expect(AuthService.getAccessToken()).toBe(response.accessToken);
    });
});

describe('isAuthenticated', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('is true for a fresh session', () => {
        seedFakeSession();

        expect(AuthService.isAuthenticated).toBe(true);
    });

    it('is false without tokens', () => {
        expect(AuthService.isAuthenticated).toBe(false);
    });

    it('is true when expires field is stale but jwt exp is in the future', () => {
        seedFakeSession({ expires: fakePastExpires() });

        expect(AuthService.isAuthenticated).toBe(true);
    });

    it('is false when both expires and jwt exp are in the past', () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });

        expect(AuthService.isAuthenticated).toBe(false);
    });
});

describe('ensureSession', () => {
    beforeEach(() => {
        localStorage.clear();
        authApiMock.post.mockClear();
    });

    it('returns true for a live session without refresh call', async () => {
        seedFakeSession();

        await expect(AuthService.ensureSession()).resolves.toBe(true);
        expect(authApiMock.post).not.toHaveBeenCalled();
    });

    it('refreshes expired session and persists new tokens', async () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        const response = makeFakeAuthResponse();
        authApiMock.post.mockResolvedValue({ data: response });

        await expect(AuthService.ensureSession()).resolves.toBe(true);
        expect(authApiMock.post).toHaveBeenCalledTimes(1);
        expect(authApiMock.post).toHaveBeenCalledWith('/auth/refresh', { refreshToken: 'fake-refresh-current' });
        expect(localStorage.getItem(FAKE_SESSION_KEYS.access)).toBe(response.accessToken);
        expect(localStorage.getItem(FAKE_SESSION_KEYS.refresh)).toBe(response.refreshToken);
    });

    it('clears tokens and returns false when refresh fails', async () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        authApiMock.post.mockRejectedValue(new Error('boom'));

        await expect(AuthService.ensureSession()).resolves.toBe(false);
        expect(localStorage.getItem(FAKE_SESSION_KEYS.access)).toBeNull();
        expect(localStorage.getItem(FAKE_SESSION_KEYS.refresh)).toBeNull();
    });

    it('returns false without refresh call when no refresh token is stored', async () => {
        localStorage.setItem(FAKE_SESSION_KEYS.access, makeFakeJwt({ exp: fakePastExp() }));

        await expect(AuthService.ensureSession()).resolves.toBe(false);
        expect(authApiMock.post).not.toHaveBeenCalled();
        expect(localStorage.getItem(FAKE_SESSION_KEYS.access)).toBeNull();
    });

    it('refreshes preemptively when jwt exp is less than 2 minutes ahead', async () => {
        seedFakeSession({ exp: fakeFutureExp(1), expires: fakePastExpires() });
        authApiMock.post.mockResolvedValue({ data: makeFakeAuthResponse() });

        await expect(AuthService.ensureSession()).resolves.toBe(true);
        expect(authApiMock.post).toHaveBeenCalledTimes(1);
    });

    it('deduplicates parallel refresh calls into one request', async () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        let resolveRefresh!: (value: unknown) => void;
        authApiMock.post.mockImplementation(
            () => new Promise((resolve) => {
                resolveRefresh = resolve;
            }),
        );

        const first = AuthService.ensureSession();
        const second = AuthService.ensureSession();
        resolveRefresh({ data: makeFakeAuthResponse() });

        await expect(first).resolves.toBe(true);
        await expect(second).resolves.toBe(true);
        expect(authApiMock.post).toHaveBeenCalledTimes(1);
    });
});

describe('refreshToken', () => {
    beforeEach(() => {
        localStorage.clear();
        authApiMock.post.mockClear();
    });

    it('returns false without throwing when endpoint rejects', async () => {
        seedFakeSession();
        authApiMock.post.mockRejectedValue(new Error('boom'));

        await expect(AuthService.refreshToken()).resolves.toBe(false);
    });
});

describe('getUserRole', () => {
    beforeEach(() => {
        localStorage.clear();
    });

    it('returns role stored in localStorage', () => {
        seedFakeSession();
        localStorage.setItem(FAKE_SESSION_KEYS.role, 'ADMIN');

        expect(AuthService.getUserRole()).toBe('ADMIN');
    });

    it('falls back to jwt role claim when role key is absent', () => {
        seedFakeSession({ access: makeFakeJwt({ exp: fakeFutureExp(), role: 'TEACHER' }) });

        expect(AuthService.getUserRole()).toBe('TEACHER');
    });
});
