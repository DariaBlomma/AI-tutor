-- liquibase formatted sql

--changeset aitutor:047-vocabulary-attempt-active-unique
--comment: У словаря ученика может быть только одна незаконченная попытка: уникальный индекс по
-- (student_id, vocabulary_id) среди IN_PROGRESS. Гонка двух одновременных стартов (двойной POST из
-- StrictMode, две вкладки) создавала вторую попытку — теперь второй запрос получает 23505 либо
-- читает уже начатую попытку под advisory-локом (см. VocabularyTrainingService.startNew).
-- Существующие дубли не чистим: индекс не применится, пока в базе есть вторые IN_PROGRESS.

CREATE UNIQUE INDEX uq_vocabulary_attempts_active_in_progress
    ON vocabulary_attempts (student_id, vocabulary_id)
    WHERE status = 'IN_PROGRESS';

--rollback DROP INDEX IF EXISTS uq_vocabulary_attempts_active_in_progress;
