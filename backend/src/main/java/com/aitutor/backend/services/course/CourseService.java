package com.aitutor.backend.services.course;

import com.aitutor.backend.dto.course.CourseByTaskResponse;
import com.aitutor.backend.dto.course.CourseRequest;
import com.aitutor.backend.dto.course.CourseResponse;
import com.aitutor.backend.dto.course.CourseSummaryResponse;
import com.aitutor.backend.dto.course.CourseTaskAddRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.CourseTask;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.TaskMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.course.CourseTaskRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.security.SecurityUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Курсы — «плейлисты» из заданий банка. Задания не копируются: курс хранит только
 * связи (course_tasks), контент меняется в банке и автоматически отражается в курсе.
 */
@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final CourseTaskRepository courseTaskRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final TaskMapper taskMapper;

    @Transactional(readOnly = true)
    public List<CourseSummaryResponse> getAll(Long teacherId) {
        // Учитель видит свои курсы; админ — курсы всех учителей (может править любые).
        List<Course> courses = SecurityUtils.isAdmin()
                ? courseRepository.findByDeletedAtIsNullOrderByCreatedAtDesc()
                : courseRepository.findByTeacherIdAndDeletedAtIsNullOrderByCreatedAtDesc(teacherId);
        return courses
                .stream()
                .map(c -> CourseSummaryResponse.builder()
                        .id(c.getId())
                        .name(c.getName())
                        .taskCount(courseTaskRepository.countByCourseId(c.getId()))
                        .createdAt(c.getCreatedAt())
                        .updatedAt(c.getUpdatedAt())
                        .build())
                .toList();
    }

    /**
     * Мои курсы с флагом «задание уже в курсе» — данные попапа выбора курса
     * на странице просмотра задания (Добавить/Удалить из курса). Чужое/удалённое
     * задание отвечает 404 так же, как TaskService.getById.
     */
    @Transactional(readOnly = true)
    public List<CourseByTaskResponse> getAllWithTaskFlag(Long taskId, Long teacherId) {
        taskRepository.findWithRelationsById(taskId)
                .filter(t -> t.getDeletedAt() == null)
                .orElseThrow(() -> new ResourceNotFoundException("Задание не найдено: id=" + taskId));

        Set<Long> courseIdsWithTask = new HashSet<>(SecurityUtils.isAdmin()
                ? courseTaskRepository.findCourseIdsByTaskIdAllTeachers(taskId)
                : courseTaskRepository.findCourseIdsByTaskId(teacherId, taskId));
        return (SecurityUtils.isAdmin()
                ? courseRepository.findByDeletedAtIsNullOrderByCreatedAtDesc()
                : courseRepository.findByTeacherIdAndDeletedAtIsNullOrderByCreatedAtDesc(teacherId))
                .stream()
                .map(c -> CourseByTaskResponse.builder()
                        .id(c.getId())
                        .name(c.getName())
                        .hasTask(courseIdsWithTask.contains(c.getId()))
                        .build())
                .toList();
    }

    /** Детали курса: состав заданий, упорядоченный по position. */
    @Transactional(readOnly = true)
    public CourseResponse getById(Long id, Long teacherId) {
        Course course = findOwnedActiveCourse(id, teacherId);
        List<CourseResponse.OrderedTask> tasks = courseTaskRepository.findWithTasksByCourseId(course.getId())
                .stream()
                .map(ct -> CourseResponse.OrderedTask.builder()
                        .position(ct.getPosition())
                        .task(taskMapper.toSummary(ct.getTask()))
                        .build())
                .toList();
        return CourseResponse.builder()
                .id(course.getId())
                .name(course.getName())
                .studentIds(course.getStudents().stream().map(User::getId).collect(java.util.stream.Collectors.toSet()))
                .createdAt(course.getCreatedAt())
                .updatedAt(course.getUpdatedAt())
                .tasks(tasks)
                .build();
    }

    @Transactional
    public CourseResponse create(CourseRequest request, Long teacherId) {
        String name = request.getName().trim();
        if (courseRepository.existsActiveByTeacherIdAndName(teacherId, name)) {
            throw new ConflictException("Курс с названием '" + name + "' уже существует");
        }
        var teacher = userRepository.findActiveById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Учитель не найден: id=" + teacherId));
        Course course = Course.builder().name(name).teacher(teacher).build();
        applyStudents(course, request.getStudentIds(), teacherId);
        // flush обязателен: getId() после persist при IDENTITY требует завершённого INSERT
        courseRepository.saveAndFlush(course);
        return getById(course.getId(), teacherId);
    }

    @Transactional
    public CourseResponse update(Long id, CourseRequest request, Long teacherId) {
        Course course = findEditableActiveCourse(id, teacherId);
        String name = request.getName().trim();
        // Уникальность проверяем по учителю-владельцу курса (при правке админом это не сам админ)
        if (courseRepository.existsActiveByTeacherIdAndName(course.getTeacher().getId(), name)
                && !course.getName().equalsIgnoreCase(name)) {
            throw new ConflictException("Курс с названием '" + name + "' уже существует");
        }
        course.setName(name);
        applyStudents(course, request.getStudentIds(), teacherId);
        course.setUpdatedAt(Instant.now());
        return getById(course.getId(), teacherId);
    }

    /** Мягкое удаление курса; связи course_tasks остаются в БД как история (FK ON DELETE CASCADE сработает только при физическом удалении). */
    @Transactional
    public void delete(Long id, Long teacherId) {
        Course course = findEditableActiveCourse(id, teacherId);
        course.setDeletedAt(Instant.now());
    }

    /**
     * Добавить задание из банка в курс. position=null — в конец; иначе хвост сдвигается
     * на +1 одним UPDATE перед вставкой (UNIQUE (course_id, position) не конфликтует:
     * Hibernate выполняет UPDATE'ы раньше INSERT при flush).
     */
    @Transactional
    public CourseResponse addTask(Long courseId, CourseTaskAddRequest request, Long teacherId) {
        Course course = findEditableActiveCourse(courseId, teacherId);

        Task task = taskRepository.findWithRelationsById(request.getTaskId())
                .orElseThrow(() -> new ResourceNotFoundException("Задание не найдено: id=" + request.getTaskId()));
        if (task.getDeletedAt() != null) {
            throw new InvalidRequestException("Нельзя добавить удалённое задание в курс");
        }
        assertMechanicNotArchived(task);
        if (courseTaskRepository.existsByCourseIdAndTaskId(course.getId(), task.getId())) {
            throw new ConflictException("Задание уже в курсе: id=" + task.getId());
        }

        int size = courseTaskRepository.countByCourseId(course.getId());
        int position = resolvePosition(request.getPosition(), size);
        if (position < size) {
            courseTaskRepository.shiftPositionsFrom(course.getId(), position);
        }
        courseTaskRepository.save(CourseTask.builder()
                .course(course)
                .task(task)
                .position(position)
                .build());
        // flush до чтения: getById идёт отдельным SELECT-запросом (JPQL), а не по managed-графу,
        // и без явной вставки связи новая строка в него бы не попала
        courseTaskRepository.flush();
        return getById(course.getId(), teacherId);
    }

    /** Убрать задание из курса: удаляется связь, задание остаётся в банке. Позиции уплотняются. */
    @Transactional
    public CourseResponse removeTask(Long courseId, Long taskId, Long teacherId) {
        Course course = findEditableActiveCourse(courseId, teacherId);
        CourseTask link = courseTaskRepository.findByCourseIdAndTaskId(course.getId(), taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Задания нет в курсе: id=" + taskId));
        courseTaskRepository.delete(link);
        renumber(course.getId());
        return getById(course.getId(), teacherId);
    }

    /**
     * Новый порядок всего состава курса (drag-and-drop): список id, позиция = индекс.
     * Валидация: ровно те же задания, что уже в курсе, без дублей.
     * Промежуточные дубли UNIQUE (course_id, position) обходятся временным сдвигом
     * новых позиций в диапазон [size, 2*size): сначала UPDATE всех строк в «буфер»,
     * затем уплотнение в 0..N-1.
     */
    @Transactional
    public CourseResponse reorder(Long courseId, List<Long> taskIds, Long teacherId) {
        Course course = findEditableActiveCourse(courseId, teacherId);
        List<CourseTask> links = courseTaskRepository.findWithTasksByCourseId(course.getId());

        if (taskIds.stream().distinct().count() != taskIds.size()) {
            throw new InvalidRequestException("В списке порядка есть повторяющиеся id заданий");
        }
        if (taskIds.size() != links.size()) {
            throw new InvalidRequestException(
                    "Список должен содержать все задания курса: ожидалось " + links.size() + ", получено " + taskIds.size());
        }
        var byTaskId = links.stream().collect(java.util.stream.Collectors.toMap(ct -> ct.getTask().getId(), ct -> ct));
        for (Long taskId : taskIds) {
            if (!byTaskId.containsKey(taskId)) {
                throw new InvalidRequestException("Задания нет в курсе: id=" + taskId);
            }
        }

        int size = links.size();
        // фаза 1: новые позиции + offset — никаких пересечений со старыми 0..size-1
        for (int i = 0; i < size; i++) {
            byTaskId.get(taskIds.get(i)).setPosition(size + i);
        }
        courseTaskRepository.saveAll(links);
        courseTaskRepository.flush();
        // фаза 2: уплотнение в 0..size-1
        for (int i = 0; i < size; i++) {
            byTaskId.get(taskIds.get(i)).setPosition(i);
        }
        courseTaskRepository.saveAll(links);
        courseTaskRepository.flush();
        return getById(course.getId(), teacherId);
    }

    /** Позиция 0..size (size = «в конец»), null тоже в конец; всё остальное — 400. */
    private int resolvePosition(Integer requested, int size) {
        if (requested == null) {
            return size;
        }
        if (requested < 0 || requested > size) {
            throw new InvalidRequestException("Некорректная позиция: " + requested + " (допустимо 0.." + size + ")");
        }
        return requested;
    }

    /** Перенумерация плотного ряда позиций 0..N-1 после удаления связи. */
    private void renumber(Long courseId) {
        List<CourseTask> remaining = courseTaskRepository.findByCourseIdOrderByPositionAsc(courseId);
        for (int i = 0; i < remaining.size(); i++) {
            remaining.get(i).setPosition(i);
        }
        courseTaskRepository.saveAll(remaining);
        courseTaskRepository.flush();
    }

    /** Guard: задание на ARCHIVED-механике нельзя добавлять в курс (grandfather для уже добавленных). */
    private void assertMechanicNotArchived(Task task) {
        if (task.getExamMechanic() != null
                && task.getExamMechanic().getStatus() == ExamMechanicStatus.ARCHIVED) {
            throw new InvalidRequestException("Задание использует архивную экзамен-механику — нельзя добавить в курс");
        }
    }

    /**
     * Полная замена привязки учеников курса (create и update). Разрешены только ученики
     * этого учителя (по student_profiles); несуществующий или чужой id — 400.
     * Пустой/null список снимает все привязки.
     */
    private void applyStudents(Course course, Set<Long> studentIds, Long teacherId) {
        Set<Long> ids = studentIds == null ? Set.of() : studentIds;
        if (ids.isEmpty()) {
            course.getStudents().clear();
            return;
        }
        List<StudentProfile> profiles = studentProfileRepository.findByUserIdIn(ids);
        if (profiles.size() != ids.size()) {
            Set<Long> found = profiles.stream()
                    .map(p -> p.getUser().getId())
                    .collect(java.util.stream.Collectors.toSet());
            List<Long> missing = ids.stream().filter(id -> !found.contains(id)).toList();
            throw new InvalidRequestException("Ученики не найдены: " + missing);
        }
        // Админ может привязать любого ученика; учитель — только своих.
        if (!SecurityUtils.isAdmin()) {
            for (StudentProfile profile : profiles) {
                if (!profile.getTeacher().getId().equals(teacherId)) {
                    throw new InvalidRequestException("Ученик не привязан к вам: id=" + profile.getUser().getId());
                }
            }
        }
        course.setStudents(profiles.stream()
                .map(StudentProfile::getUser)
                .collect(java.util.stream.Collectors.toCollection(HashSet::new)));
    }

    /** Курс виден владельцу и админу; чужой/удалённый курс — как несуществующий или 403. */
    private Course findOwnedActiveCourse(Long id, Long teacherId) {
        Course course = courseRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Курс не найден: id=" + id));
        if (!course.getTeacher().getId().equals(teacherId) && !SecurityUtils.isAdmin()) {
            throw new org.springframework.security.access.AccessDeniedException("Курс принадлежит другому учителю");
        }
        return course;
    }

    /**
     * Правка курса (update/delete/состав заданий): учитель — только владелец и пока курс
     * ещё не назначен ученикам (course_students пуст); админ может править любой.
     */
    private Course findEditableActiveCourse(Long id, Long teacherId) {
        Course course = findOwnedActiveCourse(id, teacherId);
        if (!SecurityUtils.isAdmin() && !course.getStudents().isEmpty()) {
            throw new InvalidRequestException("Курс назначен ученикам — правка недоступна");
        }
        return course;
    }

    /** Id курсов учителя, где указано задание. */
    public Set<Long> getCourseIdsForTask(Long taskId, Long teacherId) {
        return new HashSet<>(courseTaskRepository.findCourseIdsByTaskId(teacherId, taskId));
    }

    /**
     * Полная синхронизация курсов для задания.
     * Удаляет задание из курсов, которых нет в targetCourseIds,
     * добавляет в курсы, которых ещё нет.
     */
    @Transactional
    public void syncTaskCourses(Long taskId, Set<Long> targetCourseIds, Long teacherId) {
        if (targetCourseIds == null) {
            targetCourseIds = Set.of();
        }

        Set<Long> currentCourseIds = new HashSet<>(
                courseTaskRepository.findCourseIdsByTaskId(teacherId, taskId));

        // Удаляем из курсов, которых нет в целевом списке
        for (Long courseId : currentCourseIds) {
            if (!targetCourseIds.contains(courseId)) {
                removeTask(courseId, taskId, teacherId);
            }
        }

        // Добавляем в новые курсы
        for (Long courseId : targetCourseIds) {
            if (!currentCourseIds.contains(courseId)) {
                CourseTaskAddRequest request = new CourseTaskAddRequest(taskId, null);
                addTask(courseId, request, teacherId);
            }
        }
    }

    /**
     * Bulk-добавление заданий в курсы.
     * Дубликаты (задание уже в курсе) молча игнорируются.
     */
    @Transactional
    public void bulkAddTasks(Set<Long> taskIds, Set<Long> courseIds, Long teacherId) {
        if (taskIds == null || courseIds == null || taskIds.isEmpty() || courseIds.isEmpty()) {
            return;
        }

        for (Long courseId : courseIds) {
            Course course = findEditableActiveCourse(courseId, teacherId);
            int size = courseTaskRepository.countByCourseId(courseId);

            for (Long taskId : taskIds) {
                // Пропускаем дубликаты
                if (courseTaskRepository.existsByCourseIdAndTaskId(courseId, taskId)) {
                    continue;
                }

                Task task = taskRepository.findWithRelationsById(taskId)
                        .orElseThrow(() -> new ResourceNotFoundException("Задание не найдено: id=" + taskId));
                if (task.getDeletedAt() != null) {
                    throw new InvalidRequestException("Нельзя добавить удалённое задание в курс");
                }
                assertMechanicNotArchived(task);

                // Добавляем в конец курса
                courseTaskRepository.save(CourseTask.builder()
                        .course(course)
                        .task(task)
                        .position(size)
                        .build());
            }
        }
    }
}
