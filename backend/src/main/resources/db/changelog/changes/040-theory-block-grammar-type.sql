-- liquibase formatted sql

--changeset aitutor:040-theory-block-grammar-type
--comment: Блок теории привязывается к грамматическому типу (тот же справочник task_types,
-- что у заданий) — страница теории фильтруется по типу.

ALTER TABLE theory_blocks ADD COLUMN grammar_type_id BIGINT;
ALTER TABLE theory_blocks
    ADD CONSTRAINT fk_theory_block_grammar_type FOREIGN KEY (grammar_type_id) REFERENCES task_types(id) ON DELETE RESTRICT;

--rollback ALTER TABLE theory_blocks DROP CONSTRAINT IF EXISTS fk_theory_block_grammar_type;
--rollback ALTER TABLE theory_blocks DROP COLUMN IF EXISTS grammar_type_id;
