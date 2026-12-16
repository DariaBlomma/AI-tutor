-- liquibase formatted sql

-- changeset aitutor:004-create-exam-mechanics-table
-- Comment(s): Каталог экзамен-механик.
CREATE TABLE exam_mechanics (
    id BIGSERIAL PRIMARY KEY,
    mechanic_key VARCHAR(64) NOT NULL,
    exam_type VARCHAR(30) NOT NULL,
    exam_year INTEGER NOT NULL,
    exam_task_number VARCHAR(16) NOT NULL,
    name VARCHAR(200) NOT NULL,
    mechanic VARCHAR(30) NOT NULL DEFAULT 'GAP_FILL',
    format_version INTEGER NOT NULL,
    scoring_model VARCHAR(40) NOT NULL,
    format_rules JSONB NOT NULL,
    scoring JSONB NOT NULL,
    valid_from_year INTEGER NOT NULL,
    valid_to_year INTEGER,
    status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_em_exam_type CHECK (exam_type IN ('NONE', 'EGE', 'OGE')),
    CONSTRAINT chk_em_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT chk_em_mechanic CHECK (mechanic IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'))
);

CREATE INDEX idx_exam_mechanics_type_year_status ON exam_mechanics (exam_type, exam_year, status);
CREATE INDEX idx_exam_mechanics_key_from_year ON exam_mechanics (mechanic_key, valid_from_year);

-- Уникальный индекс для идемпотентности сидов (ON CONFLICT DO NOTHING)
CREATE UNIQUE INDEX uq_exam_mechanics_key_year ON exam_mechanics (mechanic_key, exam_year);

-- rollback DROP INDEX IF EXISTS uq_exam_mechanics_key_year;
-- rollback DROP INDEX IF EXISTS idx_exam_mechanics_key_from_year;
-- rollback DROP INDEX IF EXISTS idx_exam_mechanics_type_year_status;
-- rollback DROP TABLE IF EXISTS exam_mechanics;