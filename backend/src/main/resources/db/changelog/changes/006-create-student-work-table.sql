-- liquibase formatted sql

--changeset aitutor:006-create-student-work-table
--comment: Факт назначения задания ученику (статус, дедлайн, общая статистика)
CREATE TABLE student_work (
    id                      BIGSERIAL PRIMARY KEY,
    student_id              BIGINT NOT NULL,
    task_id                 BIGINT NOT NULL,
    status                  VARCHAR(20) NOT NULL DEFAULT 'ASSIGNED'
                                CHECK (status IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'PENDING_REVIEW', 'NEEDS_REVISION')),
    deadline                TIMESTAMP WITH TIME ZONE,
    started_at              TIMESTAMP WITH TIME ZONE,
    created_at              TIMESTAMP WITH TIME ZONE,
    completed_at            TIMESTAMP WITH TIME ZONE,

    -- Статистика для отчета
    first_try_correct       INT DEFAULT 0,
    correct_after_hints     INT DEFAULT 0,
    total_hints_given       INT DEFAULT 0,
    teacher_report          TEXT,                   -- Комментарий ИИ по выполненной работе
    deleted_at              TIMESTAMP WITH TIME ZONE,   -- Soft-delete назначения

    CONSTRAINT fk_work_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_work_task FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE RESTRICT
);

CREATE INDEX idx_student_work_student ON student_work(student_id);
CREATE INDEX idx_student_work_status ON student_work(status);

-- Частичный уникальный индекс: у одной пары (student_id, task_id) может быть
-- только ОДНО активное назначение (ASSIGNED/IN_PROGRESS). Завершённые
-- (COMPLETED/EXPIRED/CANCELLED/PENDING_REVIEW/NEEDS_REVISION) строки остаются в истории
-- и не мешают назначить задание повторно.
CREATE UNIQUE INDEX uq_student_work_active_task
    ON student_work(student_id, task_id)
    WHERE deleted_at IS NULL
      AND status IN ('ASSIGNED', 'IN_PROGRESS');

--rollback DROP INDEX IF EXISTS uq_student_work_active_task;
--rollback DROP INDEX IF EXISTS idx_student_work_status;
--rollback DROP INDEX IF EXISTS idx_student_work_student;
--rollback DROP TABLE IF EXISTS student_work;