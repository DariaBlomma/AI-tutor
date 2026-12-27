-- liquibase formatted sql

--changeset aitutor:035-create-vocabulary-words-table
--comment: Строки словарика — чистый текст без разметки. Каждая строка textarea учителя —
-- отдельная запись; переносы строк сохраняются структурно (одна строка = одна запись).
CREATE TABLE vocabulary_words (
                                  id BIGSERIAL PRIMARY KEY,
                                  vocabulary_id BIGINT NOT NULL,
                                  content TEXT NOT NULL,
                                  sort_order INT NOT NULL,

                                  CONSTRAINT fk_vw_vocabulary FOREIGN KEY (vocabulary_id) REFERENCES vocabularies(id) ON DELETE CASCADE
);

CREATE INDEX idx_vocabulary_words_order ON vocabulary_words(vocabulary_id, sort_order);

--rollback DROP TABLE IF EXISTS vocabulary_words;
