-- liquibase formatted sql

--changeset aitutor:031-create-lessons-table
--comment: Уроки учебного каталога, привязанные к курсу. Верстка страниц уроков живёт на фронте,
-- слаг — стабильный идентификатор, по которому фронт решает, какую вьюху рисовать.
CREATE TABLE lessons (
                         id BIGSERIAL PRIMARY KEY,
                         course_id BIGINT NOT NULL,
                         slug VARCHAR(120) NOT NULL,        -- Человекочитаемый id: «lesson-1-all-tenses» и т.п.
                         title VARCHAR(200) NOT NULL,
                         sort_order INT NOT NULL,           -- Порядок урока внутри курса
                         created_by BIGINT NOT NULL,        -- Урок создал учитель
                         created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                         updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                         deleted_at TIMESTAMP WITH TIME ZONE,

                         CONSTRAINT fk_lesson_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT,
                         CONSTRAINT fk_lesson_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

-- Слаг уникален только среди неудалённых уроков (soft-delete, по образцу uq_topics_name_active)
CREATE UNIQUE INDEX uq_lessons_slug_active ON lessons (slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_lessons_course_order ON lessons(course_id, sort_order);

--rollback DROP TABLE IF EXISTS lessons;
