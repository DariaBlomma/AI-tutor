-- liquibase formatted sql

--changeset daria:025-add-teacher-review-statuses-to-student-work
--comment: Добавить статусы PENDING_REVIEW и NEEDS_REVISION в check constraint student_work.status
ALTER TABLE student_work DROP CONSTRAINT student_work_status_check;
ALTER TABLE student_work ADD CONSTRAINT student_work_status_check
    CHECK (status IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED', 'PENDING_REVIEW', 'NEEDS_REVISION'));

--rollback ALTER TABLE student_work DROP CONSTRAINT student_work_status_check;
--rollback ALTER TABLE student_work ADD CONSTRAINT student_work_status_check CHECK (status IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED'));
