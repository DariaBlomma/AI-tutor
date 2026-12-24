-- liquibase formatted sql

--changeset aitutor:026-create-image-files-table
--comment: Картинки, загруженные на сервер (материал устного монолога ЕГЭ — tasks.context.imageUrls,
-- по аналогии с audio_files). Связь с заданием — через URL в context.imageUrls (/image/files/{public_id});
-- entity_type/entity_id (nullable) заложены под будущие источники файлов, пока NULL — как у аудио.

CREATE TABLE image_files (
    id                BIGSERIAL PRIMARY KEY,
    public_id         UUID NOT NULL UNIQUE,           -- публичный id для URL выдачи /image/files/{public_id}
    original_filename VARCHAR(255) NOT NULL,          -- имя файла у загрузившего (только для UI)
    mime_type         VARCHAR(64) NOT NULL,           -- MIME по magic bytes (ImageMimeDetector)
    size_bytes        BIGINT NOT NULL,
    storage_filename  VARCHAR(255) NOT NULL,          -- имя файла на диске ({public_id}.{ext}, без пути)
    entity_type       VARCHAR(20),                    -- 'task' | 'student_work'; пока NULL — связь через tasks.context
    entity_id         BIGINT,
    created_by        BIGINT NOT NULL,                -- ID загрузившего (учитель)
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_image_files_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_image_files_created_at ON image_files (created_at);

-- Поиск задания по URL картинки из tasks.context.imageUrls (массив): защита от удаления
-- используемых файлов, cleanup orphan, доступ ученика. GIN с jsonb_path_ops — проверка
-- «массив содержит строку» одним индексом вместо перебора заданий.
CREATE INDEX idx_tasks_context_image_urls ON tasks USING gin ((context->'imageUrls') jsonb_path_ops);

--rollback DROP INDEX IF EXISTS idx_tasks_context_image_urls;
--rollback DROP INDEX IF EXISTS idx_image_files_created_at;
--rollback DROP TABLE IF EXISTS image_files;
