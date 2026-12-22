import axios from 'axios';
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL } from '@/shared/types';
import { AuthService } from '@/auth/services/AuthService';

export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const access = AuthService.getAccessToken();
    if (access) {
        config.headers.Authorization = `Bearer ${access}`;
    }
    return config;
});

// Флаг на запросе: помечаем уже повторённые запросы, чтобы не зациклить 401 → refresh → 401.
type RetriableConfig = AxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        const original = error.config as RetriableConfig | undefined;
        const status = error.response?.status;
        const url = original?.url ?? '';

        // Трогаем только 401 на обычных запросах; auth-эндпоинты (login/signup/refresh/...)
        // возвращают свои ошибки как есть — их обработчики живут в хуках.
        const isAuthEndpoint = url.startsWith('/auth/');
        if (status === 401 && original && !original._retry && !isAuthEndpoint) {
            original._retry = true;

            // Обновление токенов и его дедупликация — в AuthService (единственный владелец):
            // параллельные 401 ждут одно обновление; при провале refresh токены НЕ стираем —
            // сессию зачистит ensureSession на следующем переходе, сетевой сбой refresh
            // не должен мгновенно выкидывать пользователя.
            const refreshed = await AuthService.refreshToken();
            if (refreshed) {
                // Request-интерцептор подставит новый access сам.
                return api(original as InternalAxiosRequestConfig);
            }
        }

        return Promise.reject(error);
    },
);
