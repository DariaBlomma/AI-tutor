# Фронт для прод-сервера: сборка Vite со статикой + nginx, отдающий её наружу.
# Основной nginx (monitoring/nginx) проксирует на этот контейнер /, а /api — на
# бэк, поэтому фронт ходит за API same-origin и CORS бэку не нужен.
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# VITE_API_URL зашивается в бандл на этапе сборки. Переменная процесса
# перекрывает .env-файлы, так что скопированный frontend/.env не мешает.
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

FROM nginx:1.29-alpine
COPY nginx-spa.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
