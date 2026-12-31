package com.aitutor.backend.services.access;

import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.repositories.StudentProfileRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;

/**
 * Общая проверка «свои ученики» (StudentAccessService): учитель — только свои
 * (student_profiles.teacher_id), админ — надмножество и работает с любым учеником.
 */
@ExtendWith(MockitoExtension.class)
class StudentAccessServiceTest {

    private static final Long TEACHER_ID = 1L;
    private static final Long OWN_STUDENT_ID = 7L;
    private static final Long FOREIGN_STUDENT_ID = 8L;

    @Mock
    private StudentProfileRepository studentProfileRepository;

    private StudentAccessService service;

    @BeforeEach
    void setUp() {
        service = new StudentAccessService(studentProfileRepository);
        lenient().when(studentProfileRepository.findByTeacherId(TEACHER_ID))
                .thenReturn(List.of(profile(OWN_STUDENT_ID)));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void ownStudent_allowed() {
        assertThatCode(() -> service.assertTeacherOwnsStudent(TEACHER_ID, OWN_STUDENT_ID))
                .doesNotThrowAnyException();
    }

    @Test
    void foreignStudent_forbidden() {
        assertThatThrownBy(() -> service.assertTeacherOwnsStudent(TEACHER_ID, FOREIGN_STUDENT_ID))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void admin_accessesAnyStudent() {
        authenticateWith("ROLE_ADMIN");

        assertThatCode(() -> service.assertTeacherOwnsStudent(TEACHER_ID, FOREIGN_STUDENT_ID))
                .doesNotThrowAnyException();
    }

    @Test
    void teacherWithoutAdminRole_stillForbidden() {
        authenticateWith("ROLE_TEACHER");

        assertThatThrownBy(() -> service.assertTeacherOwnsStudent(TEACHER_ID, FOREIGN_STUDENT_ID))
                .isInstanceOf(AccessDeniedException.class);
    }

    private static StudentProfile profile(Long userId) {
        return StudentProfile.builder()
                .user(User.builder().id(userId).build())
                .build();
    }

    private static void authenticateWith(String... authorities) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "test-user", "n/a",
                java.util.Arrays.stream(authorities).map(SimpleGrantedAuthority::new).toList()));
    }
}
