package com.aitutor.backend.services.user;

import com.aitutor.backend.dto.auth.SignUpRequest;
import com.aitutor.backend.dto.student.StudentStatsDto;
import com.aitutor.backend.dto.user.UserResponse;
import com.aitutor.backend.dto.user.UserResponseWithPassword;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.helpers.TeacherCodeGenerator;
import com.aitutor.backend.mappers.UserMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository.StudentStatsAggregate;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentWorkRepository studentWorkRepository;
    private final StudentWorkItemProgressRepository progressRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    /**
     * Регистрация учителя и ученика (роль приходит из UI). Одна транзакция:
     * - TEACHER: автоматически генерируется уникальный teacherCode для ссылки-приглашения;
     * - STUDENT: обязателен teacherCode учителя — по нему ученик привязывается к учителю
     *   и сразу создаётся его student_profile (ручных правок в БД больше не нужно).
     */
    @Transactional
    public UserResponse create(SignUpRequest request) {
        if (request.getRole() == UserRole.ADMIN) {
            throw new InvalidRequestException("Самостоятельная регистрация с ролью ADMIN запрещена");
        }
        // Нормализация: email — в нижний регистр. Логин больше не вводится при регистрации —
        // генерируем из email (см. generateUserNameFromEmail); вход работает и по логину, и по email.
        // Меняем DTO до маппинга, чтобы userMapper.toEntityWithoutPassword не мог его перезаписать.
        request.setEmail(request.getEmail().trim().toLowerCase());
        final String email = request.getEmail();
        final String userName = generateUserNameFromEmail(email);

        if (userRepository.findActiveByEmail(email).isPresent()) {
            log.warn("Попытка регистрации с существующим email: email='{}'", email);
            throw new ConflictException("User with such email already exists");
        }

        // Валидируем привязку ДО создания пользователя, чтобы при ошибке не остался «сиротский» аккаунт
        User teacher = null;
        if (request.getRole() == UserRole.STUDENT) {
            teacher = resolveTeacherByCode(request.getTeacherCode());
        }

        User userForSaving = userMapper.toEntityWithoutPassword(request);
        // Логин сгенерирован из email — маппер его не заполняет (поля в запросе больше нет)
        userForSaving.setUserName(userName);
        userForSaving.setPassword(passwordEncoder.encode(request.getPassword()));

        if (request.getRole() == UserRole.TEACHER) {
            userForSaving.setTeacherCode(generateUniqueTeacherCode());
        }

        User savedUser;
        try {
            savedUser = userRepository.saveAndFlush(userForSaving);
        } catch (DataIntegrityViolationException e) {
            // Гонка при параллельной регистрации ловится частичными уникальными индексами
            // uq_users_user_name_active / uq_users_email_active (см. changeset 016)
            log.warn("Конфликт уникальности при регистрации: username='{}', email='{}'", userName, email);
            throw new ConflictException("Имя пользователя или email уже заняты");
        }

        if (request.getRole() == UserRole.STUDENT) {
            studentProfileRepository.save(StudentProfile.builder()
                    .user(savedUser)
                    .teacher(teacher)
                    .build());
            log.info("Ученик '{}' привязан к учителю id={} по коду '{}'",
                    savedUser.getUserName(), teacher.getId(), request.getTeacherCode());
        }

        log.info("Успешно создан новый пользователь: username='{}', role='{}', id={}",
                savedUser.getUserName(), savedUser.getRole(), savedUser.getId());
        // enrichWithTeacher читает profile.getTeacher() в пределах этой транзакции (LAZY-ассоциация)
        return enrichWithTeacher(userMapper.toResponse(savedUser), savedUser);
    }

    /**
     * Для STUDENT подтягивает привязанного учителя из student_profiles в поле teacher ответа,
     * чтобы фронтенд мог показать ученику имя его учителя (после регистрации/во входа в профиль).
     * Для TEACHER остаётся null — собственные данные учителя видны в полях самого UserResponse.
     */
    private UserResponse enrichWithTeacher(UserResponse response, User user) {
        if (user.getRole() == UserRole.STUDENT) {
            studentProfileRepository.findByUserId(user.getId())
                    .ifPresent(profile -> response.setTeacher(userMapper.toTeacherBrief(profile.getTeacher())));
        }
        return response;
    }

    @Transactional(readOnly = true)
    public UserResponse getMe(Long userId) {
        User user = userRepository.findActiveById(userId).orElseThrow(
                () -> new ResourceNotFoundException("User does not exist or deleted with such id " + userId)
        );
        UserResponse response = enrichWithTeacher(userMapper.toResponse(user), user);
        // Статистика нужна только профилю-ученику (экран «Профиль»); учителю — null.
        if (user.getRole() == UserRole.STUDENT) {
            response.setStats(buildStudentStats(userId));
        }
        return response;
    }

    /**
     * Статистика ученика для профиля: выполнено работ, среднее время решения и ошибки.
     * Ошибки считаются по финальным ответам пунктов через агрегатный запрос (без N+1),
     * логика совпадает с countFinalErrors в отчётах учителя.
     */
    private StudentStatsDto buildStudentStats(Long studentId) {
        List<StudentWork> works = studentWorkRepository
                .findByStudentIdAndDeletedAtIsNullOrderByCreatedAtDesc(studentId);
        int completedCount = (int) works.stream()
                .filter(w -> w.getStatus() == TaskAssignmentStatus.COMPLETED)
                .count();
        Long avgTimeSeconds = works.stream()
                .filter(w -> w.getStatus() == TaskAssignmentStatus.COMPLETED
                        && w.getStartedAt() != null && w.getCompletedAt() != null)
                .mapToLong(w -> Duration.between(w.getStartedAt(), w.getCompletedAt()).getSeconds())
                .average()
                .stream()
                .mapToLong(Math::round)
                .boxed()
                .findFirst()
                .orElse(null);

        Set<Long> completedIds = works.stream()
                .filter(w -> w.getStatus() == TaskAssignmentStatus.COMPLETED)
                .map(StudentWork::getId)
                .collect(Collectors.toSet());
        // В счётчик ошибок попадают только реально выполненные работы: у назначений,
        // закрытых по лимиту подсказок (EXPIRED/CANCELLED), финальные ответы не показываем.
        long errorsCount = progressRepository.aggregateByStudent(studentId).stream()
                .filter(row -> completedIds.contains(row.getWorkId()))
                .mapToLong(StudentStatsAggregate::getErrorCount)
                .sum();

        return StudentStatsDto.builder()
                .completedCount(completedCount)
                .avgTimeSeconds(avgTimeSeconds)
                .errorsCount(errorsCount)
                .build();
    }

    @Transactional(readOnly = true)
    public UserResponseWithPassword getMeWithPassword(String userNameOrEmail) {
        // Вход допускает и логин, и email (определяется одним запросом, без ветвления по '@')
        User user = userRepository.findActiveByUserNameOrEmail(userNameOrEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist or deleted with identifier: " + userNameOrEmail));
        UserResponseWithPassword response = userMapper.toResponseWithPassword(user);
        // teacher заполняется в той же транзакции, что и загрузка user (LAZY-ассоциация profile.getTeacher())
        enrichWithTeacher(response, user);
        return response;
    }

    /**
     * Логин больше не вводится при регистрации: генерируем из email — часть до '@'.
     * Коллизии (case-insensitive среди неудалённых, согласовано с uq_users_user_name_active)
     * разрешаем суффиксом -2, -3…; гонку параллельных регистраций с одним префиксом
     * догоняет уникальный индекс (DataIntegrityViolationException в create).
     * Колонка users.user_name VARCHAR(200) — базу обрезаем до 190 с запасом под суффикс.
     */
    private String generateUserNameFromEmail(String email) {
        int at = email.indexOf('@');
        String base = (at > 0 ? email.substring(0, at) : email).trim();
        if (base.isEmpty()) {
            base = "user";
        }
        if (base.length() > 190) {
            base = base.substring(0, 190);
        }
        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUserNameIgnoreCaseAndDeletedAtIsNull(candidate)) {
            suffix++;
            candidate = base + "-" + suffix;
        }
        return candidate;
    }

    private User resolveTeacherByCode(String teacherCode) {
        if (teacherCode == null || teacherCode.isBlank()) {
            throw new InvalidRequestException("Для регистрации ученика необходим код учителя (teacherCode)");
        }
        User teacher = userRepository.findByTeacherCodeIgnoreCase(teacherCode.trim())
                .orElseThrow(() -> new InvalidRequestException("Учитель с кодом '" + teacherCode.trim() + "' не найден"));
        if (teacher.getRole() != UserRole.TEACHER) {
            // теоретически невозможно (код есть только у учителей), но защищаемся на будущее
            throw new InvalidRequestException("Код учителя недействителен");
        }
        return teacher;
    }

    /** Генерация кода с повторной попыткой при коллизии (UNIQUE на teacher_code). */
    private String generateUniqueTeacherCode() {
        for (int attempt = 0; attempt < 5; attempt++) {
            String code = TeacherCodeGenerator.next();
            if (!userRepository.existsByTeacherCode(code)) {
                return code;
            }
        }
        // маловероятно, но лучше упасть явно, чем словить DataIntegrityViolation из save()
        throw new DataIntegrityViolationException("Не удалось уникально сгенерировать код учителя");
    }
}