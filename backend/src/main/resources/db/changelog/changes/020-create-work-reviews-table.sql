-- liquibase formatted sql

--changeset aitutor:020-create-work-reviews-table
--comment: Ручная проверка учителем устной работы ученика (1:1 к student_work): расшифровка ответа,
-- балл, ошибки и комментарий с цветной разметкой (HTML из Tiptap). Верхнюю границу балла в CHECK
-- не зашиваем — она зависит от экзамен-механики (exam_mechanics.scoring.maxScore), её проверяет сервис.
-- Комментарий ИИ (student_work.teacher_report) — отдельное поле, сюда не входит.

CREATE TABLE work_reviews (
    id               BIGSERIAL PRIMARY KEY,
    student_work_id  BIGINT NOT NULL,
    transcript_html  TEXT NOT NULL,                  -- расшифровка устного ответа ученика
    score            INTEGER NOT NULL,               -- балл, 0..maxScore механики
    errors_html      TEXT,                           -- ошибки с цветной разметкой (необязательно)
    comment_html     TEXT,                           -- комментарий с цветной разметкой (необязательно)
    reviewed_by      BIGINT NOT NULL,                -- учитель, сохранивший проверку
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_work_reviews_work FOREIGN KEY (student_work_id) REFERENCES student_work(id) ON DELETE CASCADE,
    CONSTRAINT fk_work_reviews_user FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT uq_work_reviews_work UNIQUE (student_work_id),
    CONSTRAINT chk_work_reviews_score CHECK (score >= 0)
);

--rollback DROP TABLE IF EXISTS work_reviews;
