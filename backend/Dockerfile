# Этап 1: Сборка проекта
FROM maven:3.9-eclipse-temurin-21 AS builder
WORKDIR /app
COPY . .
RUN mvn clean package -DskipTests

# Этап 2: Финальный образ
FROM eclipse-temurin:21-jre
WORKDIR /app

# Устанавливаем curl для healthcheck
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*

# Создаем непривилегированного пользователя и группу
RUN groupadd -r appuser && useradd -r -g appuser -d /app -s /sbin/nologin appuser

# Копируем jar и меняем владельца на appuser
COPY --from=builder /app/target/*.jar app.jar
RUN chown -R appuser:appuser /app

# Создаем папку для аудио и отдаем её appuser
RUN mkdir -p /data/audio && chown -R appuser:appuser /data

# Переключаемся на непривилегированного пользователя
USER appuser

ENTRYPOINT ["java", "-Xmx350m", "-Xss512k", "-jar", "app.jar"]