-- liquibase formatted sql

--changeset aitutor:048-attempt-words-reference-dictionary
--comment: Ответы тренировок больше не хранят снимок слова — текст ответа всегда читается из строки
-- словаря (правка строки меняет отчёты). Удаление строки словаря удаляет её ответы физически
-- (FK CASCADE): итоги тренировок пересчитываются на сервисе. Сначала убираем осиротевшие ответы
-- (word_id NULL от прежних удалений), затем ужесточаем связь и сбрасываем снимок.

DELETE FROM vocabulary_attempt_words WHERE word_id IS NULL;

ALTER TABLE vocabulary_attempt_words DROP CONSTRAINT IF EXISTS fk_vocabulary_attempt_words_word;
ALTER TABLE vocabulary_attempt_words ALTER COLUMN word_id SET NOT NULL;
ALTER TABLE vocabulary_attempt_words
    ADD CONSTRAINT fk_vocabulary_attempt_words_word FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE CASCADE;

ALTER TABLE vocabulary_attempt_words DROP COLUMN word;
ALTER TABLE vocabulary_attempt_words DROP COLUMN transcription;
ALTER TABLE vocabulary_attempt_words DROP COLUMN translation;

-- Откат — только структура: восстановленные колонки пустые, данные снимков не вернуть.
--rollback ALTER TABLE vocabulary_attempt_words ADD COLUMN translation TEXT;
--rollback ALTER TABLE vocabulary_attempt_words ADD COLUMN transcription TEXT;
--rollback ALTER TABLE vocabulary_attempt_words ADD COLUMN word TEXT;
--rollback ALTER TABLE vocabulary_attempt_words DROP CONSTRAINT fk_vocabulary_attempt_words_word;
--rollback ALTER TABLE vocabulary_attempt_words ALTER COLUMN word_id DROP NOT NULL;
--rollback ALTER TABLE vocabulary_attempt_words ADD CONSTRAINT fk_vocabulary_attempt_words_word FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE SET NULL;
