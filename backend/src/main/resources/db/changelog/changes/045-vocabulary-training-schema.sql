-- liquibase formatted sql

--changeset aitutor:045-vocabulary-training-schema
--comment: Прохождение словарей учеником — схема под весь процесс сразу (тренировка, отчёты и Leitner
-- реализуются отдельными этапами). Четыре таблицы: vocabulary_progress — коробка (Box 1–5) и срок
-- повторения слова у ученика; vocabulary_attempts — одна тренировка: REVIEW (по наступившему сроку —
-- двигает коробки и streak) или PRACTICE (все слова — ничего не меняет, «освежить в памяти»);
-- vocabulary_attempt_words — ответы по словам (снимок слова на момент тренировки);
-- vocabulary_student_stats — streak ученика по словарю. «Выучено N / M», точность, ✅/❌ и
-- «на сегодня всё» не хранятся — считаются из этих таблиц. Интервалы коробок — константы кода.

-- 1. Прогресс слова у ученика (Leitner). Строка появляется при первом ответе по сроку;
-- строки нет — слово новое и доступно сразу. Удаление строки словаря удаляет её прогресс.
CREATE TABLE vocabulary_progress (
    id                BIGSERIAL PRIMARY KEY,
    student_id        BIGINT NOT NULL,
    word_id           BIGINT NOT NULL,
    box               INTEGER NOT NULL DEFAULT 1,
    next_review_date  DATE,                           -- NULL — срока ещё нет, слово доступно сразу
    correct_count     INTEGER NOT NULL DEFAULT 0,
    wrong_count       INTEGER NOT NULL DEFAULT 0,
    last_answered_at  TIMESTAMP WITH TIME ZONE,       -- последний ответ по сроку
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_vocabulary_progress_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_vocabulary_progress_word FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE CASCADE,
    CONSTRAINT chk_vocabulary_progress_box CHECK (box BETWEEN 1 AND 5)
);

CREATE UNIQUE INDEX uq_vocabulary_progress_student_word ON vocabulary_progress (student_id, word_id);

-- Слова с наступившим сроком — по ученику.
CREATE INDEX idx_vocabulary_progress_student_review ON vocabulary_progress (student_id, next_review_date);

-- 2. Тренировка: строка создаётся на старте, completed_at заполняется на отправке;
-- незаконченная (completed_at IS NULL) в историю и статистику не попадает.
CREATE TABLE vocabulary_attempts (
    id              BIGSERIAL PRIMARY KEY,
    student_id      BIGINT NOT NULL,
    vocabulary_id   BIGINT NOT NULL,
    kind            VARCHAR(20) NOT NULL,
    started_at      TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at    TIMESTAMP WITH TIME ZONE,         -- NULL — тренировка не закончена
    total_words     INTEGER NOT NULL DEFAULT 0,
    correct_words   INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_vocabulary_attempts_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_vocabulary_attempts_vocabulary FOREIGN KEY (vocabulary_id) REFERENCES vocabularies(id) ON DELETE CASCADE,
    CONSTRAINT chk_vocabulary_attempts_kind CHECK (kind IN ('REVIEW', 'PRACTICE')),
    CONSTRAINT chk_vocabulary_attempts_correct CHECK (correct_words BETWEEN 0 AND total_words)
);

-- История тренировок: ученика по словарю и словаря по всем ученикам (даты в списке учителя).
CREATE INDEX idx_vocabulary_attempts_student ON vocabulary_attempts (student_id, vocabulary_id, completed_at DESC);
CREATE INDEX idx_vocabulary_attempts_vocabulary ON vocabulary_attempts (vocabulary_id, completed_at DESC);

-- 3. Ответы по словам — детальный отчёт. Слово, транскрипция и перевод — снимок на момент
-- тренировки: правка словаря не меняет старые отчёты. word_id — связь со строкой словаря
-- (SET NULL, если строку удалили); audio_file_id — запись ученика в «Произношении»
-- (SET NULL, когда запись удалит очистка аудио). Одна запись принадлежит одному ответу.
CREATE TABLE vocabulary_attempt_words (
    id               BIGSERIAL PRIMARY KEY,
    attempt_id       BIGINT NOT NULL,
    word_id          BIGINT,
    sort_order       INTEGER NOT NULL,
    word             TEXT NOT NULL,
    transcription    TEXT,
    translation      TEXT,
    student_answer   TEXT,                           -- печатный ответ («Новые слова»)
    audio_file_id    BIGINT,                         -- запись ученика («Произношение»)
    is_correct       BOOLEAN NOT NULL,

    CONSTRAINT fk_vocabulary_attempt_words_attempt FOREIGN KEY (attempt_id) REFERENCES vocabulary_attempts(id) ON DELETE CASCADE,
    CONSTRAINT fk_vocabulary_attempt_words_word FOREIGN KEY (word_id) REFERENCES vocabulary_words(id) ON DELETE SET NULL,
    CONSTRAINT fk_vocabulary_attempt_words_audio FOREIGN KEY (audio_file_id) REFERENCES audio_files(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX uq_vocabulary_attempt_words_audio ON vocabulary_attempt_words (audio_file_id);

-- Разбор отчёта по словам — в порядке показа.
CREATE INDEX idx_vocabulary_attempt_words_attempt ON vocabulary_attempt_words (attempt_id, sort_order);

-- Поиск ответов по строке словаря (удаление строки) без полного скана.
CREATE INDEX idx_vocabulary_attempt_words_word ON vocabulary_attempt_words (word_id);

-- 4. Streak ученика по словарю: дни подряд с завершённой тренировкой REVIEW. Строка появляется
-- после первой такой тренировки; строки нет — streak 0.
CREATE TABLE vocabulary_student_stats (
    id                BIGSERIAL PRIMARY KEY,
    student_id        BIGINT NOT NULL,
    vocabulary_id     BIGINT NOT NULL,
    streak            INTEGER NOT NULL DEFAULT 0,
    longest_streak    INTEGER NOT NULL DEFAULT 0,
    last_review_date  DATE,                          -- день последней завершённой REVIEW; NULL — её ещё не было
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_vocabulary_student_stats_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_vocabulary_student_stats_vocabulary FOREIGN KEY (vocabulary_id) REFERENCES vocabularies(id) ON DELETE CASCADE,
    CONSTRAINT uq_vocabulary_student_stats_student_vocabulary UNIQUE (student_id, vocabulary_id)
);

-- Статистика всех учеников по словарю (страница истории и статистики учителя).
CREATE INDEX idx_vocabulary_student_stats_vocabulary ON vocabulary_student_stats (vocabulary_id);

--rollback DROP TABLE IF EXISTS vocabulary_attempt_words;
--rollback DROP TABLE IF EXISTS vocabulary_attempts;
--rollback DROP TABLE IF EXISTS vocabulary_progress;
--rollback DROP TABLE IF EXISTS vocabulary_student_stats;
