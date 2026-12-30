-- liquibase formatted sql

--changeset aitutor:038-lesson-content-theory
--comment: Контент урока как JSONB-документ (конструктор секций) + стиль оформления урока +
-- библиотека переиспользуемых блоков теории.

-- Стиль оформления урока: новогодний или обычный. CASUAL — по умолчанию,
-- чтобы существующие строки получили корректное значение.
ALTER TABLE lessons ADD COLUMN style VARCHAR(20) NOT NULL DEFAULT 'CASUAL';
ALTER TABLE lessons ADD CONSTRAINT ck_lessons_style CHECK (style IN ('CASUAL', 'NEW_YEAR'));

-- Контент секций урока (warm up, word bank, gap-тексты, аудио, speaking и т.д.) —
-- один JSON-документ { version, sections: [...] } по образцу tasks.context.
-- NULL — контент ещё не собран (старые хардкод-уроки до пересборки в конструкторе).
ALTER TABLE lessons ADD COLUMN content JSONB;

-- Переиспользуемые блоки теории: название + текст (иллюстрации — отдельные секции урока).
CREATE TABLE theory_blocks (
                               id BIGSERIAL PRIMARY KEY,
                               teacher_id BIGINT NOT NULL,      -- владелец блока — учитель
                               title VARCHAR(200) NOT NULL,
                               text TEXT NOT NULL,
                               created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                               updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
                               deleted_at TIMESTAMP WITH TIME ZONE,

                               CONSTRAINT fk_theory_block_teacher FOREIGN KEY (teacher_id) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_theory_blocks_teacher ON theory_blocks(teacher_id);

--rollback ALTER TABLE lessons DROP COLUMN IF EXISTS content;
--rollback ALTER TABLE lessons DROP CONSTRAINT IF EXISTS ck_lessons_style;
--rollback ALTER TABLE lessons DROP COLUMN IF EXISTS style;
--rollback DROP TABLE IF EXISTS theory_blocks;
