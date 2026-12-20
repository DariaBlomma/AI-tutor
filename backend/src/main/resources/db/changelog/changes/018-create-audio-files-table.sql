-- liquibase formatted sql

--changeset aitutor:018-create-audio-files-table
--comment: Аудиофайлы, загруженные на сервер (альтернатива внешним ссылкам в tasks.context).
-- Связь с заданием — через tasks.context.audioUrl = '/audio/files/' || public_id; entity_type/entity_id
-- (nullable) заложены под будущие источники файлов ('task', task_id) / ('student_work', work_id),
-- чтобы при добавлении ученических записей не мигрировать данные.

CREATE TABLE audio_files (
    id                BIGSERIAL PRIMARY KEY,
    public_id         UUID NOT NULL UNIQUE,           -- публичный id для URL выдачи /audio/files/{public_id}
    original_filename VARCHAR(255) NOT NULL,          -- имя файла у загрузившего (только для UI)
    mime_type         VARCHAR(64) NOT NULL,           -- MIME по magic bytes (AudioMimeDetector)
    size_bytes        BIGINT NOT NULL,
    storage_filename  VARCHAR(255) NOT NULL,          -- имя файла на диске ({public_id}.{ext}, без пути)
    entity_type       VARCHAR(20),                    -- 'task' | 'student_work'; пока NULL — связь через tasks.context
    entity_id         BIGINT,
    created_by        BIGINT NOT NULL,                -- ID загрузившего (учитель)
    created_at        TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audio_files_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT
);

CREATE INDEX idx_audio_files_created_at ON audio_files (created_at);

-- Поиск задания по аудио-URL из tasks.context (проверка прав ученика, защита от удаления
-- используемых файлов, cleanup orphan) — btree по выражению вместо full scan по tasks.
CREATE INDEX idx_tasks_context_audio_url ON tasks ((context->>'audioUrl'));

--rollback DROP INDEX IF EXISTS idx_tasks_context_audio_url;
--rollback DROP INDEX IF EXISTS idx_audio_files_created_at;
--rollback DROP TABLE IF EXISTS audio_files;
