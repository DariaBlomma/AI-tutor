package com.aitutor.backend.services.student;

import com.aitutor.backend.dto.student.*;
import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.entities.StudentProfile;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExecutionVariant;
import com.aitutor.backend.enums.ItemProgressStatus;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.services.task.TaskItemAnswers;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Назначение конкретных заданий конкретным ученикам (учитель) и просмотр
 * своих назначений (ученик). Курс здесь не участвует — это папка для учителя,
 * фронт разворачивает её состав в taskIds сам. Оценок нет: только статус и дедлайн.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StudentWorkService {

    private final StudentWorkRepository studentWorkRepository;
    private final StudentWorkItemProgressRepository progressRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final UserRepository userRepository;
    private final TaskRepository taskRepository;
    private final TaskItemAnswers taskItemAnswers;

    /**
     * Пакетное назначение: декартово произведение ученики × задания в одной транзакции.
     * Дубли (уже есть АКТИВНОЕ назначение той же пары) молча пропускаются;
     * повтор разрешён, если предыдущее COMPLETED / EXPIRED / CANCELLED.
     */
    @Transactional
    public AssignmentResultResponse assign(Long teacherId, AssignTasksRequest request) {
        if (request.isDeadlineInPast()) {
            throw new InvalidRequestException("Дедлайн не может быть в прошлом");
        }

        List<Long> studentIds = distinct(request.getStudentIds());
        List<Long> taskIds = distinct(request.getTaskIds());

        // Права: жёсткая привязка ученик ↔ один учитель, поэтому assigned_by не храним —
        // проверяем, что все ученики числятся за этим учителем в student_profiles.
        Map<Long, StudentProfile> profilesByUserId = studentProfileRepository.findByTeacherId(teacherId)
                .stream()
                .collect(Collectors.toMap(p -> p.getUser().getId(), Function.identity()));
        for (Long studentId : studentIds) {
            if (!profilesByUserId.containsKey(studentId)) {
                throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
            }
        }

        List<Task> tasks = taskRepository.findAllById(taskIds);
        if (tasks.size() != taskIds.size()) {
            throw new ResourceNotFoundException("Некоторые задания не найдены в банке");
        }
        for (Task task : tasks) {
            if (task.getDeletedAt() != null) {
                throw new InvalidRequestException("Нельзя назначить удалённое задание: id=" + task.getId());
            }
            if (task.getExamMechanic() != null
                    && task.getExamMechanic().getStatus() == ExamMechanicStatus.ARCHIVED) {
                throw new InvalidRequestException("Задание использует архивную экзамен-механику — нельзя назначить: id=" + task.getId());
            }
        }

        int created = 0;
        int skipped = 0;
        List<StudentWork> toSave = new ArrayList<>();
        for (Long studentId : studentIds) {
            User student = userRepository.findActiveById(studentId)
                    .filter(u -> u.getRole() == UserRole.STUDENT)
                    .orElseThrow(() -> new InvalidRequestException("Ученик не найден или удалён: id=" + studentId));

            Set<Long> alreadyActive = studentWorkRepository.findActiveTaskIds(studentId, taskIds);

            for (Task task : tasks) {
                if (alreadyActive.contains(task.getId())) {
                    skipped++;
                    continue;
                }
                toSave.add(StudentWork.builder()
                        .student(student)
                        .task(task)
                        .status(TaskAssignmentStatus.ASSIGNED)
                        .deadline(request.getDeadline())
                        .executionVariant(request.getExecutionVariant() == null
                                ? ExecutionVariant.TRAINING
                                : request.getExecutionVariant())
                        .build());
                created++;
            }
        }
        if (!toSave.isEmpty()) {
            studentWorkRepository.saveAll(toSave);
        }
        return AssignmentResultResponse.builder()
                .createdCount(created)
                .skippedDuplicateCount(skipped)
                .build();
    }

    /** Отмена назначения учителем: статус CANCELLED (запись остаётся как история), права — через профиль ученика. */
    @Transactional
    public StudentWorkResponse cancel(Long teacherId, Long workId) {
        StudentWork work = studentWorkRepository.findByIdAndDeletedAtIsNull(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Назначение не найдено: id=" + workId));
        assertTeacherOwnsStudent(teacherId, work.getStudent().getId());
        if (work.getStatus() != TaskAssignmentStatus.ASSIGNED && work.getStatus() != TaskAssignmentStatus.IN_PROGRESS) {
            throw new InvalidRequestException("Нельзя отменить назначение со статусом " + work.getStatus());
        }
        work.setStatus(TaskAssignmentStatus.CANCELLED);
        return toResponse(work);
    }

    /** Поля, по которым разрешена сортировка списка назначений (защита от произвольных полей). */
    private static final Map<String, String> SORT_WHITELIST = Map.of(
            "deadline", "deadline",
            "status", "status",
            "createdAt", "createdAt");
    private static final int MAX_PAGE_SIZE = 100;

    /**
     * Условие «задание из списка» — для страниц, которые показывают работы по конкретным
     * заданиям (например, уроки). null/пустой список — условие не добавляется (возвращаем null);
     * список обрезается до MAX_PAGE_SIZE id. Package-private static — unit-тест без контекста.
     */
    static Specification<StudentWork> taskIdsIn(List<Long> taskIds) {
        if (taskIds == null || taskIds.isEmpty()) {
            return null;
        }
        List<Long> ids = taskIds.stream().limit(MAX_PAGE_SIZE).toList();
        return (root, query, cb) -> root.get("task").get("id").in(ids);
    }

    /**
     * Пагинированный список работ ученика. Сортировка: sort — только из SORT_WHITELIST
     * (по умолчанию createdAt desc), direction — asc|desc (по умолчанию desc).
     * Второй ключ createdAt DESC — детерминированная раздача одинаковых значений.
     * Фильтрация по статусу, дедлайну (deadlineFrom / deadlineTo / deadlineExcludeFrom)
     * и createdAt (createdAtFrom) — для UI-пресетов.
     * Для COMPLETED: completedAtFrom / completedAtTo — фильтрация по дате выполнения.
     */
    @Transactional(readOnly = true)
    public Page<StudentWorkResponse> getMyWorkPage(Long studentId, int page, int size,
                                                   String sort, String direction,
                                                   TaskAssignmentStatus status,
                                                   ExecutionVariant executionVariant,
                                                   Instant deadlineFrom, Instant deadlineTo,
                                                   Instant deadlineExcludeFrom,
                                                   Instant createdAtFrom,
                                                   Instant completedAtFrom, Instant completedAtTo,
                                                   List<Long> taskIds) {
        String property = SORT_WHITELIST.get(sort == null ? "createdAt" : sort);
        if (property == null) {
            throw new InvalidRequestException("Недопустимое поле сортировки: " + sort
                    + ". Разрешено: " + SORT_WHITELIST.keySet());
        }
        Sort.Direction dir = "asc".equalsIgnoreCase(direction)
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        // NULLS_LAST: работы без дедлайна не всплывают в начало списка.
        Sort.Order primary = Sort.Order.by(property).with(dir).nullsLast();
        Sort sortSpec = Sort.by(primary).and(Sort.by(Sort.Direction.DESC, "createdAt"));
        PageRequest request = PageRequest.of(Math.max(page, 0),
                Math.min(Math.max(size, 1), MAX_PAGE_SIZE), sortSpec);

        // Используем Specification для фильтрации — JPQL не умеет корректно работать
        // с nullable enum-параметрами в PostgreSQL.
        Specification<StudentWork> spec = Specification.<StudentWork>where((root, query, cb) ->
                cb.equal(root.get("student").get("id"), studentId)
        ).and((root, query, cb) ->
                cb.isNull(root.get("deletedAt"))
        );
        // Задания урока: только работы по перечисленным заданиям; без параметра — как раньше.
        Specification<StudentWork> taskIdsSpec = taskIdsIn(taskIds);
        if (taskIdsSpec != null) {
            spec = spec.and(taskIdsSpec);
        }
        if (status != null) {
            final TaskAssignmentStatus s = status;
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), s));
        }
        if (executionVariant != null) {
            final ExecutionVariant ev = executionVariant;
            spec = spec.and((root, query, cb) -> cb.equal(root.get("executionVariant"), ev));
        }
        if (deadlineFrom != null) {
            final Instant df = deadlineFrom;
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("deadline"), df));
        }
        if (deadlineTo != null) {
            final Instant dt = deadlineTo;
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("deadline"), dt));
        }
        if (deadlineExcludeFrom != null) {
            final Instant def = deadlineExcludeFrom;
            // deadline IS NULL OR deadline > excludeFrom
            spec = spec.and((root, query, cb) ->
                    cb.or(
                            cb.isNull(root.get("deadline")),
                            cb.greaterThan(root.get("deadline"), def)
                    )
            );
        }
        if (createdAtFrom != null) {
            final Instant cf = createdAtFrom;
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("createdAt"), cf));
        }
        if (completedAtFrom != null) {
            final Instant caf = completedAtFrom;
            spec = spec.and((root, query, cb) -> cb.greaterThanOrEqualTo(root.get("completedAt"), caf));
        }
        if (completedAtTo != null) {
            final Instant cat = completedAtTo;
            spec = spec.and((root, query, cb) -> cb.lessThanOrEqualTo(root.get("completedAt"), cat));
        }

        return studentWorkRepository.findAll(spec, request)
                .map(this::toResponse);
    }

    /**
     * Краткий прогресс ученика («2 из 5») по АКТИВНЫМ назначениям: ASSIGNED / IN_PROGRESS.
     * COMPLETED / EXPIRED / CANCELLED не учитываются — только то, что актуально по времени
     * (просроченные работы фоновая задача заранее переводит в EXPIRED).
     * totalItems — суммарное число единиц прогресса во всех активных работах: для matching
     * это пары (утверждения с эталоном, «лишние» не считаются), для остальных форматов — пункты;
     * solvedItems — закрытые единицы (SOLVED + FAILED): «выполнено, пусть и с ошибками».
     */
    @Transactional(readOnly = true)
    public StudentProgressOverviewResponse getProgressOverview(Long studentId) {
        List<StudentWork> activeWorks = studentWorkRepository.findActiveByStudent(studentId);
        if (activeWorks.isEmpty()) {
            return StudentProgressOverviewResponse.builder()
                    .totalActiveWorks(0).worksFullySolved(0)
                    .totalItems(0).solvedItems(0).hintsUsed(0)
                    .build();
        }

        List<Long> workIds = activeWorks.stream().map(StudentWork::getId).toList();
        Map<Long, StudentWorkItemProgressRepository.WorkProgressAggregate> aggByWork =
                progressRepository.aggregateByWorkIds(workIds).stream()
                        .collect(Collectors.toMap(
                                StudentWorkItemProgressRepository.WorkProgressAggregate::getWorkId,
                                Function.identity()));

        int totalItems = 0;
        int solvedItems = 0;
        int hintsUsed = 0;
        int worksFullySolved = 0;
        for (StudentWork work : activeWorks) {
            int itemsInWork = (int) work.getTask().getItems().stream()
                    .filter(taskItemAnswers::countsTowardsProgress)
                    .count();
            var agg = aggByWork.get(work.getId());
            int closed = agg == null ? 0 : intOf(agg.getClosedCount());
            // Старые данные могли содержать прогресс по «лишним» утверждениям — выше пар не считаем.
            closed = Math.min(closed, itemsInWork);
            totalItems += itemsInWork;
            solvedItems += closed;
            hintsUsed += agg == null ? 0 : intOf(agg.getHintsUsed());
            // Работа «закрыта», когда все её единицы прогресса закрыты (complete ещё можно не нажимать).
            if (itemsInWork > 0 && closed >= itemsInWork) {
                worksFullySolved++;
            }
        }

        return StudentProgressOverviewResponse.builder()
                .totalActiveWorks(activeWorks.size())
                .worksFullySolved(worksFullySolved)
                .totalItems(totalItems)
                .solvedItems(solvedItems)
                .hintsUsed(hintsUsed)
                .build();
    }

    private static int intOf(Number value) {
        return value == null ? 0 : value.intValue();
    }

    /**
     * Автоперевод просроченных активных назначений в EXPIRED (фича дедлайнов).
     * Каждые 15 минут; массовый UPDATE — без загрузки сущностей в память.
     */
    @Scheduled(fixedDelayString = "PT15M")
    @Transactional
    public void expireOverdueAssignments() {
        int expired = studentWorkRepository.expireOverdue(Instant.now());
        if (expired > 0) {
            log.info("Авто-expired назначений с истёкшим дедлайном: {}", expired);
        }
    }

    private void assertTeacherOwnsStudent(Long teacherId, Long studentId) {
        boolean owns = studentProfileRepository.findByTeacherId(teacherId).stream()
                .anyMatch(p -> p.getUser().getId().equals(studentId));
        if (!owns) {
            throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
        }
    }

    private StudentWorkResponse toResponse(StudentWork work) {
        Task task = work.getTask();
        List<TaskItem> items = task.getItems() == null
                ? List.of()
                : task.getItems();
        
        // Единицы прогресса: для matching — пары (утверждения с эталоном), «лишние» не считаются;
        // для остальных форматов — все пункты.
        List<TaskItem> countedItems = items.stream()
                .filter(taskItemAnswers::countsTowardsProgress)
                .toList();
        int totalItems = countedItems.size();

        // «Выполнено» = закрытые единицы (SOLVED + FAILED): пусть и с ошибками, но сделано.
        int completedItems = 0;
        if (totalItems > 0) {
            Map<Long, ItemProgressStatus> statusByItemId = progressRepository.findByWorkIdWithItem(work.getId())
                    .stream()
                    .collect(Collectors.toMap(
                            p -> p.getTaskItem().getId(),
                            p -> p.getStatus(),
                            (a, b) -> a));
            completedItems = (int) countedItems.stream()
                    .map(item -> statusByItemId.get(item.getId()))
                    .filter(status -> status == ItemProgressStatus.SOLVED || status == ItemProgressStatus.FAILED)
                    .count();
        }
        
        return StudentWorkResponse.builder()
                .id(work.getId())
                .taskId(task.getId())
                .taskPublicId(task.getPublicId())
                .taskName(task.getName())
                .status(work.getStatus())
                .executionVariant(work.getExecutionVariant())
                .deadline(work.getDeadline())
                .assignedAt(work.getCreatedAt())
                .createdAt(work.getCreatedAt())
                .startedAt(work.getStartedAt())
                .completedAt(work.getCompletedAt())
                .levels(task.getLevels() != null ? task.getLevels().stream().map(Enum::name).collect(Collectors.toSet()) : null)
                .taskTypes(mapTaskTypes(task.getTaskTypes()))
                .topics(mapTopics(task.getTopics()))
                .mechanic(task.getMechanic())
                .isMixed(task.getIsMixed())
                .completedItems(completedItems)
                .totalItems(totalItems)
                .examMechanicName(task.getExamMechanic() == null ? null : task.getExamMechanic().getName())
                .build();
    }

    private List<TaskTypeResponse> mapTaskTypes(Set<com.aitutor.backend.entities.TaskType> types) {
        if (types == null) return List.of();
        return types.stream()
                .map(tt -> TaskTypeResponse.builder()
                        .id(tt.getId())
                        .name(tt.getName())
                        .description(tt.getDescription())
                        .isActive(tt.getIsActive())
                        .build())
                .toList();
    }

    private List<TopicResponse> mapTopics(Set<com.aitutor.backend.entities.Topic> topics) {
        if (topics == null) return List.of();
        return topics.stream()
                .map(t -> TopicResponse.builder().id(t.getId()).name(t.getName()).build())
                .toList();
    }

    private static List<Long> distinct(List<Long> ids) {
        return new ArrayList<>(new HashSet<>(ids));
    }
}
