// Бэкенд: server.port 8080, context-path /api (см. application.yaml).
// Прокси не используем — базовый URL берётся из окружения.
export const API_BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api';
