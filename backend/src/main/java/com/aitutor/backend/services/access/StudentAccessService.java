package com.aitutor.backend.services.access;

import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

/**
 * Проверка привязки ученика к учителю (student_profiles.teacher_id).
 * Общая точка вместо прежних дубликатов assertTeacherOwnsStudent в сервисах.
 * ADMIN — надмножество учителя: видит и работает с любым учеником.
 */
@Service
@RequiredArgsConstructor
public class StudentAccessService {

    private final StudentProfileRepository studentProfileRepository;

    /** 403, если ученик не привязан к учителю и запрашивающий не админ. */
    public void assertTeacherOwnsStudent(Long teacherId, Long studentId) {
        if (SecurityUtils.isAdmin()) {
            return;
        }
        boolean owns = studentProfileRepository.findByTeacherId(teacherId).stream()
                .anyMatch(profile -> profile.getUser().getId().equals(studentId));
        if (!owns) {
            throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
        }
    }
}
