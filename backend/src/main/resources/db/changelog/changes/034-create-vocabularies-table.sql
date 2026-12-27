-- liquibase formatted sql

--changeset aitutor:034-create-vocabularies-table
--comment: Словарики (прототип): «Новые слова» и «Произношение» как отдельные словари,
-- привязанные к уроку и к одному ученику. Назначение множеству учеников — на следующем этапе.
CREATE TABLE vocabularies (
                              id BIGSERIAL PRIMARY KEY,
                              lesson_id BIGINT NOT NULL,
                              student_id BIGINT NOT NULL,
                              kind VARCHAR(20) NOT NULL,        -- NEW_WORDS | PRONUNCIATION
                              title VARCHAR(300) NOT NULL,      -- Автогенерация: «{Урок}. New words | дд.ММ.гггг»
                              created_by BIGINT NOT NULL,       -- Создал учитель
                              created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                              updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                              deleted_at TIMESTAMP WITH TIME ZONE,

                              CONSTRAINT fk_vocabulary_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE RESTRICT,
                              CONSTRAINT fk_vocabulary_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE RESTRICT,
                              CONSTRAINT fk_vocabulary_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
                              CONSTRAINT chk_vocabulary_kind CHECK (kind IN ('NEW_WORDS', 'PRONUNCIATION'))
);

CREATE INDEX idx_vocabularies_lesson ON vocabularies(lesson_id);
CREATE INDEX idx_vocabularies_student ON vocabularies(student_id);

--rollback DROP TABLE IF EXISTS vocabularies;
