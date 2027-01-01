import axios from 'axios';
import { API_BASE_URL } from '@/shared/types';
import type {AuthError, AuthResponse, JwtTokenMin, LoginModel, SignUpModel, ForgotPasswordModel, ResetPasswordModel, UserRole} from "@/auth/types";

const ACCESS_KEY = 'token:access';
const REFRESH_KEY = 'token:refresh';
const EXPIRES_KEY = 'token:expires';
const ROLE_KEY = 'token:role';
const ERROR_KEY = 'auth:error';

// Превентивное обновление access-токена: если до истечения остаётся меньше этого времени.
const REFRESH_AHEAD_MS = 2 * 60 * 1000;

// Чистый клиент для /auth/*: без 401-интерцептора, чтобы ошибка refresh не запускала
// повторное обновление (риск бесконечного цикла). AuthService — единственный владелец
// токенов, поэтому api-клиент с интерцепторами сюда не импортируется (получился бы цикл).
const authApi = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export class AuthService {
    public static token: JwtTokenMin | undefined;

    // Общий промис обновления: параллельные вызовы (несколько 401, ensureSession + 401)
    // ждут одно обновление, а не дерут /auth/refresh N раз. Ротация на бэке одноразовая:
    // второй параллельный refresh с тем же токеном получил бы 401 и стёр бы сессию.
    private static refreshPromise: Promise<boolean> | null = null;

    static init() {
        const access = localStorage.getItem(ACCESS_KEY);
        const refresh = localStorage.getItem(REFRESH_KEY);
        const expires = localStorage.getItem(EXPIRES_KEY);

        if (access && refresh && expires) {
            this.token = { access, refresh, expires };
        }
    }

    // Синхронизирует токен с localStorage: источник истины один — AuthService, но
    // состояние в памяти могло устареть (обновление в другой вкладке), поэтому
    // каждое чтение токенов идёт через этот синк.
    private static syncFromStorage(): void {
        const access = localStorage.getItem(ACCESS_KEY);
        const refresh = localStorage.getItem(REFRESH_KEY);
        const expires = localStorage.getItem(EXPIRES_KEY);

        if (access && refresh && expires) {
            this.token = { access, refresh, expires };
        } else {
            this.token = undefined;
        }
    }

    // Актуальный access-токен для Authorization-заголовка (401-интерцептор axios, <audio>).
    static getAccessToken(): string | undefined {
        this.syncFromStorage();
        return this.token?.access;
    }

    static setToken(authResponse: AuthResponse) {
        this.token = {
            expires: authResponse.expiresAt,
            access: authResponse.accessToken,
            refresh: authResponse.refreshToken
        };

        localStorage.setItem(ACCESS_KEY, this.token.access);
        localStorage.setItem(REFRESH_KEY, this.token.refresh);
        localStorage.setItem(EXPIRES_KEY, this.token.expires);

        // Роль из AuthResponse сохраняем для редиректа по роли (учитель/ученик).
        if (authResponse.role) {
            localStorage.setItem(ROLE_KEY, authResponse.role);
        }
    }

    static removeToken() {
        this.token = undefined;
        localStorage.removeItem(ACCESS_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(EXPIRES_KEY);
        localStorage.removeItem(ROLE_KEY);
    }

    // Id текущего пользователя — из claim "userId" access-токена (бэк выдаёт токены с этим claim).
    static getUserId(): number | undefined {
        this.syncFromStorage();
        const payload = this.decodeJwtPayload(this.token?.access);
        const value = payload?.userId;
        const id = typeof value === 'number' ? value : Number(value);
        return Number.isFinite(id) ? id : undefined;
    }

    static setError(error: AuthError) {
        localStorage.setItem(ERROR_KEY, JSON.stringify(error));
    }

    static getError(): AuthError | undefined {
        const error = localStorage.getItem(ERROR_KEY);
        if (error) {
            return JSON.parse(error);
        }
    }

    static removeError() {
        localStorage.removeItem(ERROR_KEY);
    }

    // Свежесть сессии по факту: синк со storage, затем сверка и с expires-полем,
    // и с claim "exp" JWT — expiresAt от бэка может расходиться с реальным TTL токена.
    static get isAuthenticated(): boolean {
        this.syncFromStorage();
        return this.hasValidSession();
    }

    // Время жизни access-токена из claim "exp" (в секундах); undefined, если разобрать не удалось.
    private static getAccessExpiresAtMs(): number | undefined {
        const payload = this.decodeJwtPayload(this.token?.access);
        const exp = Number(payload?.exp);
        return Number.isFinite(exp) ? exp * 1000 : undefined;
    }

    // Актуальность сессии: сверяемся и с localStorage (его обновляет интерцептор при 401),
    // и с claim "exp" из JWT — expiresAt от бэка может расходиться с реальным TTL токена.
    private static hasValidSession(): boolean {
        this.syncFromStorage();
        if (!this.token?.access) return false;

        const fromExpiresField = this.token.expires ? Date.parse(this.token.expires) > Date.now() : false;
        const jwtExp = this.getAccessExpiresAtMs();
        const fromJwt = jwtExp !== undefined && jwtExp > Date.now();

        return fromExpiresField || fromJwt;
    }

    // Роль пользователя: из AuthResponse (localStorage) либо из access-токена (JWT claim "role").
    static getUserRole(): UserRole | undefined {
        this.syncFromStorage();
        const stored = localStorage.getItem(ROLE_KEY);
        if (stored === 'TEACHER' || stored === 'STUDENT' || stored === 'ADMIN') {
            return stored;
        }

        const payload = this.decodeJwtPayload(this.token?.access);
        if (!payload) return undefined;

        const role = (payload.role ?? payload.authorities) as string | string[] | undefined;
        const value = Array.isArray(role) ? role[0] : role;
        if (!value) return undefined;

        const normalized = value.replace(/^ROLE_/, '').toUpperCase();
        return normalized === 'TEACHER' || normalized === 'STUDENT' || normalized === 'ADMIN'
            ? normalized
            : undefined;
    }

    /** Учительский доступ: TEACHER или ADMIN (ADMIN — надмножество TEACHER). */
    static hasTeacherAccess(): boolean {
        const role = this.getUserRole();
        return role === 'TEACHER' || role === 'ADMIN';
    }

    /** Права администратора: создание/правка справочников (грам-типы) и т.п. */
    static hasAdminAccess(): boolean {
        return this.getUserRole() === 'ADMIN';
    }

    /**
     * Правка ресурса: владелец или админ (задания/курсы/уроки — единая схема прав).
     * ownerId null/undefined → управлять нельзя (старые данные без автора).
     */
    static canManageResource(ownerId: number | null | undefined): boolean {
        if (this.hasAdminAccess()) return true;
        const userId = this.getUserId();
        return ownerId != null && userId != null && ownerId === userId;
    }

    private static decodeJwtPayload(token?: string): Record<string, unknown> | undefined {
        try {
            const payload = token?.split('.')[1];
            if (!payload) return undefined;

            const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
            const json = decodeURIComponent(
                atob(base64)
                    .split('')
                    .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join(''),
            );
            return JSON.parse(json) as Record<string, unknown>;
        } catch {
            return undefined;
        }
    }

    static async signUp(data: SignUpModel) {
        const response = await authApi.post<AuthResponse>('/auth/signup', data);

        this.setToken(response.data);
        return response.data;
    }

    static async login(data: LoginModel) {
        const response = await authApi.post<AuthResponse>('/auth/login', data);

        if (response.data) {
            this.setToken(response.data);
            return true;
        }

        return false;
    }

    // POST /api/auth/forgot-password -> 204 No Content.
    // Бэк всегда отвечает нейтрально: существование аккаунта не раскрывается.
    static async forgotPassword(data: ForgotPasswordModel): Promise<void> {
        await authApi.post<void>('/auth/forgot-password', data);
    }

    // POST /api/auth/reset-password -> 200 OK (см. ResetPasswordRequest).
    // Бросает InvalidTokenException-ошибку бэка при недействительном/просроченном токене.
    static async resetPassword(data: ResetPasswordModel): Promise<void> {
        await authApi.post<void>('/auth/reset-password', data);
    }

    // Единая async-проверка сессии для лоадеров роутов: синхронизирует состояние со
    // storage, при протухшем access обновляется по refresh-токену, при живом access
    // с близким истечением — превентивно. false — сессии нет, токены очищены.
    static async ensureSession(): Promise<boolean> {
        this.syncFromStorage();

        if (!this.hasValidSession()) {
            // Access-токен истёк — пробуем обновить по refresh-токену из storage.
            const refreshed = await this.refreshToken();
            if (!refreshed) {
                this.removeToken();
            }
            return refreshed;
        }

        // Сессия жива, но access скоро истекает (например, пользователь вернулся к открытой
        // вкладке спустя время) — обновляем превентивно, чтобы следующий запрос не дал 401.
        const jwtExp = this.getAccessExpiresAtMs();
        if (jwtExp !== undefined && jwtExp - Date.now() < REFRESH_AHEAD_MS) {
            await this.refreshToken();
        }

        return this.hasValidSession();
    }

    static async signOut() {
        try {
            // POST /api/auth/logout с refresh-токеном в теле и access в Authorization
            // (см. AuthController.logout); через чистый клиент, чтобы 401 мёртвой сессии
            // не попадал в 401-интерцептор.
            await authApi.post('/auth/logout', { refreshToken: this.token?.refresh }, {
                headers: this.buildAuthHeaders(),
            });
        } catch {
            // ignore
        }
        this.removeToken();
    }

    // Authorization-заголовок из актуального access-токена (logout); без токена — без заголовка.
    private static buildAuthHeaders(): Record<string, string> | undefined {
        const access = this.getAccessToken();
        return access ? { Authorization: `Bearer ${access}` } : undefined;
    }

    // Обновление пары токенов: единственная точка вызова /auth/refresh (с дедупликацией).
    // Используется и 401-интерцептором axios, и ensureSession. Ошибка обновления не
    // выбрасывается — возвращается false; очистку токенов при провале делает ensureSession.
    static async refreshToken(): Promise<boolean> {
        if (this.refreshPromise) {
            return this.refreshPromise;
        }

        this.refreshPromise = this.doRefreshToken().finally(() => {
            this.refreshPromise = null;
        });
        return this.refreshPromise;
    }

    private static async doRefreshToken(): Promise<boolean> {
        this.syncFromStorage();
        if (!this.token?.refresh) return false;

        try {
            const response = await authApi.post<AuthResponse>('/auth/refresh', {
                refreshToken: this.token.refresh,
            });

            if (response.data) {
                this.setToken(response.data);
                return true;
            }
        } catch {
            // ignore
        }

        return false;
    }

    static async tryRefreshToken(): Promise<JwtTokenMin> {
        if (this.token && this.isAuthenticated) {
            return this.token;
        }

        if (this.token?.refresh) {
            const success = await this.refreshToken();
            if (success && this.token) {
                return this.token;
            }
        }

        throw new Error('Fail to refresh token');
    }
}
