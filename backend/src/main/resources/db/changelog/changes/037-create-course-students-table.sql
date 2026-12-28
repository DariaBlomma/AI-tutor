-- liquibase formatted sql

--changeset aitutor:037-create-course-students-table
--comment: Привязка учеников к курсу. student_id — users с ролью STUDENT;
-- принадлежность учителю курса проверяется на сервисном уровне (student_profiles).
CREATE TABLE course_students (
                                 course_id BIGINT NOT NULL,
                                 student_id BIGINT NOT NULL,
                                 PRIMARY KEY (course_id, student_id),

                                 CONSTRAINT fk_cs_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
                                 CONSTRAINT fk_cs_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_course_students_student ON course_students(student_id);

--rollback DROP TABLE IF EXISTS course_students;
