-- liquibase formatted sql

-- changeset aitutor:026-create-exam-mechanics-table
-- Comment(s): Каталог экзамен-механик (управляемый закрытый справочник). Каждая строка — версия
-- формата задания для конкретного экзамена и года: номер задания, базовый формат пункта,
-- JSON-правила формата (format_rules) и модель баллов (scoring). Версии одной механики
-- связываются mechanic_key; архив — status + soft-delete (deleted_at). valid_to_year = NULL
-- означает «действует по настоящее время».
CREATE TABLE exam_mechanics (
                                id BIGSERIAL PRIMARY KEY,
                                mechanic_key VARCHAR(64) NOT NULL,            -- стабильная идентичность механики между версиями (напр. EGE_LISTENING_MATCHING)
                                exam_type VARCHAR(30) NOT NULL,               -- NONE / EGE / OGE (совпадает с enum ExamType)
                                exam_year INTEGER NOT NULL,                   -- год экзамена, к которому относится версия (напр. 2027)
                                exam_task_number VARCHAR(16) NOT NULL,        -- номер задания: "1" или диапазон "19-24"
                                name VARCHAR(200) NOT NULL,
                                base_item_type VARCHAR(30),                   -- enum ItemType; NULL для новых форматов, которых ещё нет в enum
                                format_version INTEGER NOT NULL,              -- ключ валидаторов формата в коде
                                scoring_model VARCHAR(40) NOT NULL,           -- ключ модели скоринга в коде (per_correct / deduction)
                                format_rules JSONB NOT NULL,                  -- параметры формата (layout, statements, answer и т.п.)
                                scoring JSONB NOT NULL,                       -- параметры баллов (maxScore, perError, pointsPerCorrect...)
                                valid_from_year INTEGER NOT NULL,
                                valid_to_year INTEGER,                        -- NULL = по настоящее время
                                status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE / ARCHIVED
                                deleted_at TIMESTAMP WITH TIME ZONE,
                                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

                                CONSTRAINT chk_em_exam_type CHECK (exam_type IN ('NONE', 'EGE', 'OGE')),
                                CONSTRAINT chk_em_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
                                CONSTRAINT chk_em_base_item_type CHECK (base_item_type IS NULL
                                    OR base_item_type IN ('WORD_FORMATION', 'GAP_FILL', 'TFNS', 'MATCHING'))
);

CREATE INDEX idx_exam_mechanics_type_year_status ON exam_mechanics (exam_type, exam_year, status);
CREATE INDEX idx_exam_mechanics_key_from_year ON exam_mechanics (mechanic_key, valid_from_year);

-- rollback DROP TABLE IF EXISTS exam_mechanics;
