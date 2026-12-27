-- liquibase formatted sql

--changeset aitutor:036-alter-vocabulary-words-created-at
--comment: created_at в vocabulary_words: колонка была пропущена в миграции 035,
-- Hibernate-валидация схемы требует её по entity VocabularyWord.
ALTER TABLE vocabulary_words
    ADD COLUMN created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP;

--rollback ALTER TABLE vocabulary_words DROP COLUMN created_at;
