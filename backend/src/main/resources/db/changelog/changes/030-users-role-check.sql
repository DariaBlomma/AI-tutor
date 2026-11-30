-- liquibase formatted sql

-- changeset aitutor:030-users-role-check
-- Comment(s): Закрытый справочник ролей: CHECK на users.role (STUDENT/TEACHER/ADMIN).
-- До этого колонка была без ограничения; вводим явный список допустимых ролей.
ALTER TABLE users ADD CONSTRAINT chk_users_role CHECK (role IN ('STUDENT', 'TEACHER', 'ADMIN'));

-- rollback ALTER TABLE users DROP CONSTRAINT IF EXISTS chk_users_role;
