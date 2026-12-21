package com.aitutor.backend.repositories;

import com.aitutor.backend.entities.WorkReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WorkReviewRepository extends JpaRepository<WorkReview, Long> {

    /** Проверка работы (не более одной — UNIQUE(student_work_id)). */
    Optional<WorkReview> findByStudentWorkId(Long studentWorkId);

    /** Проверки списка работ одним запросом — отчёты без N+1 по устным попыткам. */
    List<WorkReview> findByStudentWorkIdIn(Collection<Long> studentWorkIds);
}
