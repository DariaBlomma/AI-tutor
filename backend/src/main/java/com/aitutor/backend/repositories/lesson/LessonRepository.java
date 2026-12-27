package com.aitutor.backend.repositories.lesson;

import com.aitutor.backend.entities.Lesson;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LessonRepository extends JpaRepository<Lesson, Long> {

    Optional<Lesson> findBySlugAndDeletedAtIsNull(String slug);

    Optional<Lesson> findByIdAndDeletedAtIsNull(Long id);

    List<Lesson> findByCourseIdAndDeletedAtIsNullOrderBySortOrderAsc(Long courseId);

    /** Уроки нескольких курсов одним запросом (для дерева каталога). */
    @Query("SELECT l FROM Lesson l WHERE l.course.id IN :courseIds AND l.deletedAt IS NULL "
            + "ORDER BY l.course.id ASC, l.sortOrder ASC")
    List<Lesson> findByCourseIdInAndDeletedAtIsNull(@Param("courseIds") List<Long> courseIds);

    /** Максимальный порядок урока внутри курса (для сортировки при создании: max + 1). */
    @Query("SELECT COALESCE(MAX(l.sortOrder), 0) FROM Lesson l WHERE l.course.id = :courseId AND l.deletedAt IS NULL")
    int findMaxSortOrderByCourseId(@Param("courseId") Long courseId);
}
