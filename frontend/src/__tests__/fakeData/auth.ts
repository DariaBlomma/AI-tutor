// Фейковые JWT и ответы авторизации для тестов AuthService, axios-интерцепторов и guard'ов.
import type { AuthResponse } from '@/auth/types';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

// Ключи сессии в localStorage — совпадают с константами AuthService.
export const FAKE_SESSION_KEYS = {
    access: 'token:access',
    refresh: 'token:refresh',
    expires: 'token:expires',
    role: 'token:role',
} as const;

// exp-claim из будущего/прошлого (в секундах, как в JWT).
export function fakeFutureExp(minutesAhead = 15): number {
    return Math.floor((Date.now() + minutesAhead * MINUTE) / SECOND);
}

export function fakePastExp(minutesAgo = 1): number {
    return Math.floor((Date.now() - minutesAgo * MINUTE) / SECOND);
}

export function fakePastExpires(minutesAgo = 1): string {
    return new Date(Date.now() - minutesAgo * MINUTE).toISOString();
}

// JWT без подписи: AuthService и аудио-URL читают только payload (вторая часть токена).
export function makeFakeJwt(claims: Record<string, unknown>): string {
    const b64url = (value: string) =>
        btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `${b64url(JSON.stringify({ alg: 'HS256' }))}.${b64url(JSON.stringify(claims))}.fake-signature`;
}

export function makeFakeAuthResponse(overrides: Partial<AuthResponse> = {}): AuthResponse {
    return {
        accessToken: makeFakeJwt({ exp: fakeFutureExp(), userId: 7, role: 'TEACHER' }),
        refreshToken: 'fake-refresh-new',
        type: 'Bearer',
        expiresAt: new Date(Date.now() + 15 * MINUTE).toISOString(),
        userName: 'dariaTeacher',
        userId: 7,
        role: 'TEACHER',
        ...overrides,
    };
}

// Кладёт ПОЛНУЮ сессию в localStorage (все три ключа, как требует AuthService.syncFromStorage).
export function seedFakeSession(
    overrides: { access?: string; refresh?: string; expires?: string; exp?: number } = {},
): { access: string; refresh: string; expires: string } {
    const access = overrides.access ?? makeFakeJwt({ exp: overrides.exp ?? fakeFutureExp() });
    const refresh = overrides.refresh ?? 'fake-refresh-current';
    const expires = overrides.expires ?? new Date(Date.now() + 15 * MINUTE).toISOString();

    localStorage.setItem(FAKE_SESSION_KEYS.access, access);
    localStorage.setItem(FAKE_SESSION_KEYS.refresh, refresh);
    localStorage.setItem(FAKE_SESSION_KEYS.expires, expires);

    return { access, refresh, expires };
}
