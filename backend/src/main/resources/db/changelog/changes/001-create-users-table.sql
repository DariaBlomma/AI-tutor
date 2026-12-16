-- liquibase formatted sql

--changeset aitutor:001-create-users-table
--comment: Таблица пользователей (аутентификация и базовые данные)
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    user_name       VARCHAR(200) NOT NULL,
    password        VARCHAR(255) NOT NULL,
    email           VARCHAR(200) NOT NULL,
    first_name      VARCHAR(200),
    last_name       VARCHAR(200),
    role            VARCHAR(20) NOT NULL DEFAULT 'STUDENT',
    teacher_code    VARCHAR(50) UNIQUE,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMP WITH TIME ZONE,

    CONSTRAINT chk_users_role CHECK (role IN ('STUDENT', 'TEACHER', 'ADMIN'))
);

-- Частичные уникальные индексы (case-insensitive, только для неудалённых)
CREATE UNIQUE INDEX uq_users_user_name_active ON users (lower(user_name)) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_users_email_active ON users (lower(email)) WHERE deleted_at IS NULL;

--rollback DROP INDEX IF EXISTS uq_users_email_active;
--rollback DROP INDEX IF EXISTS uq_users_user_name_active;
--rollback DROP TABLE IF EXISTS users;