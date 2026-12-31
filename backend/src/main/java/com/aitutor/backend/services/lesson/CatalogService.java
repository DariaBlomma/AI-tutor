package com.aitutor.backend.services.lesson;

import com.aitutor.backend.dto.lesson.CatalogCourseResponse;
import com.aitutor.backend.dto.lesson.LessonResponse;
import com.aitutor.backend.dto.lesson.LessonSummaryResponse;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.LessonMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Чтение каталога курсов и уроков — обеим ролям (дефолтный matcher authenticated).
 * Учитель видит свои курсы; ученик — только курсы, к которым он привязан
 * (course_students, миграция 037).
 */
@Service
@RequiredArgsConstructor
public class CatalogService {

    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final LessonMapper lessonMapper;

    @Transactional(readOnly = true)
    public List<CatalogCourseResponse> getCourses(Long userId, boolean isTeacher) {
        // Каталог общий: учитель и админ видят все курсы (правка — только своя); ученик — привязанные.
        List<Course> courses = isTeacher
                ? courseRepository.findByDeletedAtIsNullOrderByCreatedAtDesc()
                : coursesForStudent(userId);
        if (courses.isEmpty()) {
            return List.of();
        }

        List<Long> courseIds = courses.stream().map(Course::getId).toList();
        Map<Long, List<LessonSummaryResponse>> lessonsByCourse = new HashMap<>();
        for (Lesson lesson : lessonRepository.findByCourseIdInAndDeletedAtIsNull(courseIds)) {
            lessonsByCourse.computeIfAbsent(lesson.getCourse().getId(), k -> new ArrayList<>())
                    .add(lessonMapper.toSummary(lesson));
        }

        return courses.stream()
                .map(course -> CatalogCourseResponse.builder()
                        .id(course.getId())
                        .name(course.getName())
                        .teacherId(course.getTeacher().getId())
                        .lessons(lessonsByCourse.getOrDefault(course.getId(), List.of()))
                        .build())
                .toList();
    }

    @Transactional(readOnly = true)
    public LessonResponse getLessonBySlug(String slug, Long userId, boolean isTeacher) {
        Lesson lesson = lessonRepository.findBySlugAndDeletedAtIsNull(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Урок не найден"));
        assertCanView(lesson, userId, isTeacher);
        return lessonMapper.toResponse(lesson);
    }

    /** Каталог ученика: только курсы своего учителя, к которым он привязан. */
    private List<Course> coursesForStudent(Long studentId) {
        StudentProfile profile = studentProfileRepository.findByUserId(studentId).orElse(null);
        if (profile == null) {
            return List.of();
        }
        return courseRepository.findBoundByTeacherIdAndStudentId(profile.getTeacher().getId(), studentId);
    }

    /** Каталог общий: учитель читает любые уроки (правка — только своя, в LessonService); ученик — уроки своего учителя. */
    private void assertCanView(Lesson lesson, Long userId, boolean isTeacher) {
        if (isTeacher) {
            return;
        }
        Long courseTeacherId = lesson.getCourse().getTeacher().getId();
        if (!Objects.equals(courseTeacherId, teacherIdOfStudent(userId))) {
            throw new AccessDeniedException("Урок доступен только своему учителю и его ученикам");
        }
    }

    private Long teacherIdOfStudent(Long studentId) {
        return studentProfileRepository.findByUserId(studentId)
                .map(profile -> profile.getTeacher().getId())
                .orElse(null);
    }
}
