// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';

const { apiMock, authApiMock } = vi.hoisted(() => {
    const makeAxiosMock = () =>
        Object.assign(vi.fn(), {
            post: vi.fn(),
            interceptors: {
                request: { use: vi.fn() },
                response: { use: vi.fn() },
            },
        });
    return { apiMock: makeAxiosMock(), authApiMock: makeAxiosMock() };
});

// Порядок создания инстансов детерминирован: при импорте AxiosInstance сначала
// оценивается AuthService (его чистый authApi = create №1), затем сам api = create №2.
vi.mock('axios', () => ({
    default: {
        create: vi.fn()
            .mockImplementationOnce(() => authApiMock)
            .mockImplementationOnce(() => apiMock),
    },
}));

import '@/core/api/AxiosInstance';

// Обработчики перехватчиков читаем сразу после импорта модуля: beforeEach с
// clearAllMocks затирает записи вызовов, но сохранённые ссылки остаются валидны.
const requestInterceptor = apiMock.interceptors.request.use.mock.calls[0][0] as (
    config: InternalAxiosRequestConfig,
) => InternalAxiosRequestConfig;
const responseErrorHandler = apiMock.interceptors.response.use.mock.calls[0][1] as (
    error: AxiosError,
) => Promise<unknown>;

import {
    FAKE_SESSION_KEYS,
    fakePastExp,
    fakePastExpires,
    makeFakeAuthResponse,
    seedFakeSession,
} from '@/__tests__/fakeData';

function makeError(url: string, retry = false): AxiosError {
    return {
        config: { url, headers: {}, _retry: retry },
        response: { status: 401 },
    } as unknown as AxiosError;
}

describe('axios request interceptor', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
    });

    it('attaches Authorization header from AuthService', () => {
        const { access } = seedFakeSession();
        const config = { headers: {}, url: '/tasks' } as InternalAxiosRequestConfig;

        requestInterceptor(config);

        expect(config.headers.Authorization).toBe(`Bearer ${access}`);
    });

    it('leaves request without Authorization when session is absent', () => {
        const config = { headers: {}, url: '/tasks' } as InternalAxiosRequestConfig;

        requestInterceptor(config);

        expect(config.headers.Authorization).toBeUndefined();
    });
});

describe('axios 401 response interceptor', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
    });

    it('retries request once after successful refresh with new token', async () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        const response = makeFakeAuthResponse();
        authApiMock.post.mockResolvedValue({ data: response });
        apiMock.mockResolvedValue({ data: 'ok' });

        await expect(responseErrorHandler(makeError('/tasks'))).resolves.toStrictEqual({ data: 'ok' });

        expect(authApiMock.post).toHaveBeenCalledTimes(1);
        expect(authApiMock.post).toHaveBeenCalledWith('/auth/refresh', { refreshToken: 'fake-refresh-current' });
        expect(localStorage.getItem(FAKE_SESSION_KEYS.access)).toBe(response.accessToken);

        // Повтор запроса идёт через request-интерцептор — заголовок уже с новым access.
        const retryConfig = { headers: {}, url: '/tasks' } as InternalAxiosRequestConfig;
        requestInterceptor(retryConfig);
        expect(retryConfig.headers.Authorization).toBe(`Bearer ${response.accessToken}`);
    });

    it('rejects 401 from auth endpoints without refreshing', async () => {
        seedFakeSession();
        const error = makeError('/auth/login');

        await expect(responseErrorHandler(error)).rejects.toBe(error);
        expect(authApiMock.post).not.toHaveBeenCalled();
    });

    it('rejects original error and keeps tokens when refresh fails', async () => {
        const { access } = seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        authApiMock.post.mockRejectedValue(new Error('boom'));
        const error = makeError('/tasks');

        await expect(responseErrorHandler(error)).rejects.toBe(error);

        // Сетевой сбой refresh не стирает сессию — зачистку делает ensureSession на переходе.
        expect(localStorage.getItem(FAKE_SESSION_KEYS.access)).toBe(access);
        expect(apiMock).not.toHaveBeenCalled();
    });

    it('does not retry an already retried request', async () => {
        seedFakeSession({ exp: fakePastExp(), expires: fakePastExpires() });
        const error = makeError('/tasks', true);

        await expect(responseErrorHandler(error)).rejects.toBe(error);
        expect(authApiMock.post).not.toHaveBeenCalled();
    });
});
