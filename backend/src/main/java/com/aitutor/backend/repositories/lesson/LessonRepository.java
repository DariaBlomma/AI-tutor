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

    /**
     * «Живая» ли ссылка на картинку в content живого урока — для cleanup (isReferenced),
     * без привязки к ученику; доступ ученика проверяет existsAccessibleByImageUrl.
     */
    @Query(value = """
            SELECT EXISTS(
                SELECT 1 FROM lessons l
                WHERE l.deleted_at IS NULL AND l.content::text LIKE '%' || :url || '%')
            """, nativeQuery = true)
    boolean existsLiveReferenceByImageUrl(@Param("url") String url);

    /**
     * Есть ли у ученика доступ к картинке: её URL встречается в content живого урока курса,
     * к которому ученик привязан (course_students, миграция 037) — доступ ученика к загруженному
     * файлу по аналогии с tasks.context. Поиск по подстроке: ссылки на картинки хранятся
     * в JSONB content произвольной структуры, а URL канонический /image/files/{publicId},
     * лишних совпадений подстрока не даёт.
     */
    @Query(value = """
            SELECT EXISTS(
                SELECT 1 FROM lessons l
                JOIN courses c ON c.id = l.course_id
                JOIN course_students cs ON cs.course_id = c.id AND cs.student_id = :studentId
                WHERE l.deleted_at IS NULL AND l.content::text LIKE '%' || :url || '%')
            """, nativeQuery = true)
    boolean existsAccessibleByImageUrl(@Param("url") String url, @Param("studentId") Long studentId);

    /**
     * Все URL картинок из content живых уроков (урок удалён — его картинки можно чистить)
     * одним запросом для ImageOrphanCleanupJob; формат URL фиксирует ImageFileUrls.
     */
    @Query(value = """
            SELECT DISTINCT (regexp_matches(l.content::text,
                '/image/files/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', 'g'))[1]
            FROM lessons l
            WHERE l.deleted_at IS NULL
            """, nativeQuery = true)
    List<String> findLiveReferencedImageUrls();
}
