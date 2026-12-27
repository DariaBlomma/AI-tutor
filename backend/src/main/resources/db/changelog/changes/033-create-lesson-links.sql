-- liquibase formatted sql

--changeset aitutor:033-create-lesson-links
--comment: Связки урока со справочниками заданий: лексические темы (topics) и грамматические типы
-- (task_types). Урок использует те же справочники, что и задание — без дублирования.

CREATE TABLE lesson_topics (
                               lesson_id BIGINT NOT NULL,
                               topic_id BIGINT NOT NULL,
                               PRIMARY KEY (lesson_id, topic_id),

                               CONSTRAINT fk_lt_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
                               CONSTRAINT fk_lt_topic FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

CREATE TABLE lesson_task_types (
                                   lesson_id BIGINT NOT NULL,
                                   task_type_id BIGINT NOT NULL,
                                   PRIMARY KEY (lesson_id, task_type_id),

                                   CONSTRAINT fk_ltt_lesson FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE,
                                   CONSTRAINT fk_ltt_task_type FOREIGN KEY (task_type_id) REFERENCES task_types(id) ON DELETE CASCADE
);

--rollback DROP TABLE IF EXISTS lesson_task_types;
--rollback DROP TABLE IF EXISTS lesson_topics;
