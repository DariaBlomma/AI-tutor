-- liquibase formatted sql

--changeset aitutor:043-vocabularies-course-scope-students
--comment: Словари: курс обязателен (course_id — существующим берём из их урока), урок становится
-- опциональным; kind переименован в mode (NEW_WORDS / PRONUNCIATION — как проходится словарь) и
-- добавлен scope (SHARED / INDIVIDUAL — для кого словарь): это два независимых параметра.
-- Назначение учеников вынесено в vocabulary_students: существующие словари были на одного ученика,
-- поэтому все они становятся INDIVIDUAL с одной строкой назначения, а колонка student_id уходит.
-- Строка слова из одного content стала word + transcription + translation (последние пока nullable:
-- старым строкам и форме словарика на странице урока взять их неоткуда).

-- 1. Курс обязателен: существующим словарям курс берём из их урока.
ALTER TABLE vocabularies ADD COLUMN course_id BIGINT;
UPDATE vocabularies v SET course_id = l.course_id FROM lessons l WHERE l.id = v.lesson_id;
ALTER TABLE vocabularies ALTER COLUMN course_id SET NOT NULL;
ALTER TABLE vocabularies
    ADD CONSTRAINT fk_vocabulary_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT;
ALTER TABLE vocabularies ALTER COLUMN lesson_id DROP NOT NULL;

-- 2. mode (бывший kind) и scope.
ALTER TABLE vocabularies DROP CONSTRAINT chk_vocabulary_kind;
ALTER TABLE vocabularies RENAME COLUMN kind TO mode;
ALTER TABLE vocabularies ADD CONSTRAINT chk_vocabulary_mode CHECK (mode IN ('NEW_WORDS', 'PRONUNCIATION'));
ALTER TABLE vocabularies ADD COLUMN scope VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL';
ALTER TABLE vocabularies ADD CONSTRAINT chk_vocabulary_scope CHECK (scope IN ('SHARED', 'INDIVIDUAL'));

-- 3. Назначение учеников: INDIVIDUAL — ровно одна строка, SHARED — 0..N (правило на сервисном уровне).
CREATE TABLE vocabulary_students (
                                     vocabulary_id BIGINT NOT NULL,
                                     student_id BIGINT NOT NULL,
                                     PRIMARY KEY (vocabulary_id, student_id),

                                     CONSTRAINT fk_vs_vocabulary FOREIGN KEY (vocabulary_id) REFERENCES vocabularies(id) ON DELETE CASCADE,
                                     CONSTRAINT fk_vs_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_vocabulary_students_student ON vocabulary_students(student_id);

INSERT INTO vocabulary_students (vocabulary_id, student_id)
SELECT id, student_id FROM vocabularies;

ALTER TABLE vocabularies DROP CONSTRAINT fk_vocabulary_student;
ALTER TABLE vocabularies DROP COLUMN student_id;
DROP INDEX IF EXISTS idx_vocabularies_student;

-- 4. Строка слова: слово / транскрипция / перевод.
ALTER TABLE vocabulary_words RENAME COLUMN content TO word;
ALTER TABLE vocabulary_words ADD COLUMN transcription TEXT;
ALTER TABLE vocabulary_words ADD COLUMN translation TEXT;

CREATE INDEX idx_vocabularies_course ON vocabularies(course_id);

-- Откат лучшими усилиями: словарь SHARED без учеников не вернуть в NOT NULL student_id — сначала назначить ученика.
--rollback DROP INDEX IF EXISTS idx_vocabularies_course;
--rollback ALTER TABLE vocabulary_words DROP COLUMN IF EXISTS translation;
--rollback ALTER TABLE vocabulary_words DROP COLUMN IF EXISTS transcription;
--rollback ALTER TABLE vocabulary_words RENAME COLUMN word TO content;
--rollback ALTER TABLE vocabularies ADD COLUMN student_id BIGINT;
--rollback UPDATE vocabularies v SET student_id = vs.student_id FROM vocabulary_students vs WHERE vs.vocabulary_id = v.id;
--rollback ALTER TABLE vocabularies ALTER COLUMN student_id SET NOT NULL;
--rollback ALTER TABLE vocabularies ADD CONSTRAINT fk_vocabulary_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE RESTRICT;
--rollback CREATE INDEX idx_vocabularies_student ON vocabularies(student_id);
--rollback DROP TABLE IF EXISTS vocabulary_students;
--rollback ALTER TABLE vocabularies DROP CONSTRAINT IF EXISTS chk_vocabulary_scope;
--rollback ALTER TABLE vocabularies DROP COLUMN IF EXISTS scope;
--rollback ALTER TABLE vocabularies DROP CONSTRAINT IF EXISTS chk_vocabulary_mode;
--rollback ALTER TABLE vocabularies RENAME COLUMN mode TO kind;
--rollback ALTER TABLE vocabularies ADD CONSTRAINT chk_vocabulary_kind CHECK (kind IN ('NEW_WORDS', 'PRONUNCIATION'));
--rollback ALTER TABLE vocabularies ALTER COLUMN lesson_id SET NOT NULL;
--rollback ALTER TABLE vocabularies DROP CONSTRAINT IF EXISTS fk_vocabulary_course;
--rollback ALTER TABLE vocabularies DROP COLUMN IF EXISTS course_id;
