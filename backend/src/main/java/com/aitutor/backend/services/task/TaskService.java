package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskCourseIdsRequest;
import com.aitutor.backend.dto.task.TaskCreateRequest;
import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.dto.task.TaskResponse;
import com.aitutor.backend.dto.task.TaskSummaryResponse;
import com.aitutor.backend.dto.task.TaskUpdateRequest;
import com.aitutor.backend.dto.task.TaskAssignmentDto;
import com.aitutor.backend.dto.task.TaskUsageResponse;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskSource;
import com.aitutor.backend.entities.Topic;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.helpers.PublicIdGenerator;
import com.aitutor.backend.mappers.TaskMapper;
import com.aitutor.backend.services.audio.AudioFileService;
import com.aitutor.backend.services.access.StudentAccessService;
import com.aitutor.backend.services.course.CourseService;
import com.aitutor.backend.services.task.format.FormatValidatorRegistry;
import com.aitutor.backend.security.SecurityUtils;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.TopicRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.ExamMechanicRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final TopicRepository topicRepository;
    private final TaskTypeRepository taskTypeRepository;
    private final UserRepository userRepository;
    private final StudentWorkRepository studentWorkRepository;
    private final StudentAccessService studentAccessService;
    private final TaskMapper taskMapper;
    private final CourseService courseService;
    private final TaskPreviewBuilder previewBuilder;
    private final TaskContentValidator contentValidator;
    private final PublicIdGenerator publicIdGenerator;
    private final ExamMechanicRepository examMechanicRepository;
    private final FormatValidatorRegistry formatValidatorRegistry;
    private final AudioFileService audioFileService;
    private final com.aitutor.backend.services.image.ImageFileService imageFileService;

    /**
     * Назначения, по которым работа ещё не завершена: ученик не начал / выполняет / сдал на проверку /
     * получил работу назад на доработку. Пока есть такое назначение, контент задания заблокирован.
     */
    private static final Set<TaskAssignmentStatus> UNFINISHED_STATUSES = Set.of(
            TaskAssignmentStatus.ASSIGNED,
            TaskAssignmentStatus.IN_PROGRESS,
            TaskAssignmentStatus.PENDING_REVIEW,
            TaskAssignmentStatus.NEEDS_REVISION);

    /**
     * Лёгкий список банка заданий: без контента (items), только мета + превью.
     * Поддерживает фильтры: тип задания (строгий/с смешанными) и поиск по name/publicId.
     * Против N+1: сначала берём только id спецификацией, затем одним запросом грузим темы, типы и уровни
     * через EntityGraph, а пункты — одним батчевым запросом (@BatchSize на Task.items) — итого 3 запроса
     * вместо 1+4N.
     */
    @Transactional(readOnly = true)
    public List<TaskSummaryResponse> getAll(Long taskTypeId, boolean includeMixed, String search) {
        Specification<Task> spec = buildSpec(taskTypeId, includeMixed, search);

        // Стабильный порядок для UI банка заданий: новые сверху
        List<Long> ids = taskRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(Task::getId).toList();
        if (ids.isEmpty()) {
            return List.of();
        }

        Map<Long, Task> byId = taskRepository.findAllByIdIn(ids).stream()
                .collect(Collectors.toMap(Task::getId, t -> t));
        // Сохраняем порядок сортировки из первого запроса
        return ids.stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(taskMapper::toSummary)
                .toList();
    }

    /**
     * Серверная пагинация банка заданий: та же спецификация фильтров, но темы, типы и уровни
     * дотягиваются только для id текущей страницы (EntityGraph), пункты — батчевым запросом;
     * итого 3 запроса на страницу.
     * excludePerformedByStudentId — фильтр «ещё не выполнялось учеником» (nullable): банк общий,
     * поэтому фильтровать можно только по своим ученикам, чужой ученик даёт 403.
     */
    @Transactional(readOnly = true)
    public Page<TaskSummaryResponse> getAllPaged(Long taskTypeId, boolean includeMixed, String search,
                                                 TaskMechanic mechanic, java.util.List<CefrLevel> levels, ExamType examType,
                                                 Long examMechanicId, List<Long> courseIds, Long excludePerformedByStudentId,
                                                 String source,
                                                 int page, int size, Long teacherId) {
        if (excludePerformedByStudentId != null) {
            studentAccessService.assertTeacherOwnsStudent(teacherId, excludePerformedByStudentId);
        }
        Specification<Task> spec = buildSpec(taskTypeId, includeMixed, search)
                .and(TaskSpecifications.byMechanic(mechanic))
                .and(TaskSpecifications.byLevels(levels))
                .and(TaskSpecifications.byExamType(examType))
                .and(TaskSpecifications.byExamMechanicId(examMechanicId))
                .and(TaskSpecifications.byCourses(courseIds))
                .and(TaskSpecifications.notPerformedByStudent(excludePerformedByStudentId))
                .and(TaskSpecifications.bySource(source));
        Sort sort = Sort.by(Sort.Direction.DESC, "createdAt");

        Page<Long> idPage = taskRepository.findAll(spec, PageRequest.of(page, size, sort))
                .map(Task::getId);
        if (idPage.isEmpty()) {
            return idPage.map(t -> null); // пустая страница с корректным totalElements
        }

        // Грузим граф только для id страницы; порядок сортировки сохраняем вручную
        List<Task> loaded = taskRepository.findPageByIdIn(idPage.getContent(),
                        PageRequest.of(0, idPage.getContent().size(), sort))
                .getContent();
        Map<Long, Task> byId = loaded.stream().collect(Collectors.toMap(Task::getId, t -> t));

        List<TaskSummaryResponse> content = idPage.getContent().stream()
                .map(byId::get)
                .filter(Objects::nonNull)
                .map(taskMapper::toSummary)
                .peek(response -> {
                    Task task = byId.get(response.getId());
                    if (task != null && teacherId != null) {
                        response.setCourseIds(courseService.getCourseIdsForTask(task.getId(), teacherId));
                    }
                })
                .toList();

        return new PageImpl<>(content, PageRequest.of(page, size, sort), idPage.getTotalElements());
    }

    private Specification<Task> buildSpec(Long taskTypeId, boolean includeMixed, String search) {
        return TaskSpecifications.notDeleted()
                .and(TaskSpecifications.excludingArchivedMechanics())
                .and(TaskSpecifications.byTaskType(taskTypeId, includeMixed))
                .and(TaskSpecifications.byNameOrPublicId(search));
    }

    /** Детальная карточка: полный контент (topics, taskTypes, items). */
    @Transactional(readOnly = true)
    public TaskResponse getById(Long id) {
        Task task = findActiveWithRelations(id);
        TaskResponse response = taskMapper.toResponse(task);
        response.setCourseIds(courseService.getCourseIdsForTask(id, task.getCreatedBy().getId()));
        return response;
    }

    /**
     * Детальная карточка по публичному id (T-000123) — страница просмотра задания.
     * Удалённое задание отвечает 404 так же, как и по внутреннему id.
     */
    @Transactional(readOnly = true)
    public TaskResponse getByPublicId(String publicId) {
        Task task = taskRepository.findWithRelationsByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Задание не найдено: publicId=" + publicId));
        if (task.getDeletedAt() != null) {
            throw new ResourceNotFoundException("Задание удалено: publicId=" + publicId);
        }
        TaskResponse response = taskMapper.toResponse(task);
        response.setCourseIds(courseService.getCourseIdsForTask(task.getId(), task.getCreatedBy().getId()));
        return response;
    }

    /**
     * Обновление только курсовой привязки задания.
     * Полная синхронизация: удаляет из курсов, которых нет в списке,
     * добавляет в новые.
     */
    @Transactional
    public TaskResponse updateTaskCourseIds(Long id, TaskCourseIdsRequest request, Long teacherId) {
        Task task = findOwnedActiveTask(id, teacherId);
        courseService.syncTaskCourses(id, request.getCourseIds(), teacherId);
        return taskMapper.toResponse(task);
    }

    /**
     * Список учеников с активными назначениями для задания.
     * Только ACTIVE (ASSIGNED / IN_PROGRESS), без удалённых.
     */
    @Transactional(readOnly = true)
    public List<TaskAssignmentDto> getAssignmentsByTaskId(Long taskId) {
        // Проверяем существование задания
        findActiveWithRelations(taskId);

        return studentWorkRepository
                .findByTaskIdAndDeletedAtIsNullAndStatusIn(taskId, Set.of(TaskAssignmentStatus.ASSIGNED, TaskAssignmentStatus.IN_PROGRESS))
                .stream()
                .map(sw -> {
                    User student = sw.getStudent();
                    return new TaskAssignmentDto(
                            student.getId(),
                            student.getUserName(),
                            student.getLastName()
                    );
                })
                .toList();
    }

    /**
     * Факт использования задания учениками (назначено/решено) — страница редактирования
     * блокирует по нему пункты и текст материала (название и инструкция всегда редактируемые).
     * Право на редактирование (владение) проверяет PUT.
     */
    @Transactional(readOnly = true)
    public TaskUsageResponse getUsageByPublicId(String publicId) {
        Task task = taskRepository.findWithRelationsByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Задание не найдено: publicId=" + publicId));
        if (task.getDeletedAt() != null) {
            throw new ResourceNotFoundException("Задание удалено: publicId=" + publicId);
        }
        return TaskUsageResponse.builder()
                .hasActiveAssignments(isContentLocked(task.getId()))
                .build();
    }

    @Transactional
    public TaskResponse create(TaskCreateRequest request, Long teacherId) {
        User teacher = userRepository.findActiveById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Учитель не найден: id=" + teacherId));

        ExamType examType = request.getExamType() == null ? ExamType.NONE : request.getExamType();
        TaskMechanic mechanic = request.getMechanic();
        ExamMechanic examMechanic = resolveMechanic(request.getExamMechanicId(), examType, true, null);
        validateExamOrGeneric(examMechanic, mechanic, request.getContext(), request.getItems());
        audioFileService.assertAvailable(request.getContext());
        // Загруженные картинки (материал монолога): все должны существовать — их мог удалить
        // cleanup, пока форма была открыта.
        imageFileService.assertAvailable(imageFileService.extractUploadedPublicIds(request.getContext()));

        Boolean isPrimary = request.getIsPrimary() == null ? Boolean.TRUE : request.getIsPrimary();
        Task parentTask = resolveParentTask(isPrimary, request.getParentTaskId(), null);
        ResolvedSource resolvedSource = resolveSource(request.getSource(), request.getSourceUrl());

        Set<Topic> topics = resolveTopics(request.getTopicIds());
        Set<TaskType> taskTypes = resolveTaskTypes(request.getTaskTypeIds());

        // task build() ещё не вызван — items создаём отдельно, связь с task проставим после build()
        List<TaskItem> items = mapItems(request.getItems());

        Task task = Task.builder()
                // публичный id из отдельной последовательности — известен до INSERT,
                // попадает сразу в INSERT (без UPDATE после вставки)
                .publicId(publicIdGenerator.nextTaskId())
                .name(request.getName())
                .instruction(request.getInstruction())
                .context(request.getContext())
                .source(resolvedSource.source())
                .sourceUrl(resolvedSource.sourceUrl())
                .createdBy(teacher)
                .topics(topics)
                .taskTypes(taskTypes)
                // Бизнес-правило: больше одного типа => задание "смешанное"
                .isMixed(taskTypes.size() > 1)
                .levels(request.getLevels() == null ? new HashSet<>() : new HashSet<>(request.getLevels()))
                .examType(examType)
                .mechanic(mechanic)
                .examMechanic(examMechanic)
                .examTaskNumber(examMechanic != null ? examMechanic.getExamTaskNumber() : null)
                .scoringModel(examMechanic != null ? examMechanic.getScoringModel() : null)
                .formatVersion(examMechanic != null ? examMechanic.getFormatVersion() : null)
                .isPrimary(isPrimary)
                .parentTask(parentTask)
                .items(items)
                .build();

        // Явная двусторонняя связь item -> task (task_id NOT NULL в БД)
        items.forEach(i -> i.setTask(task));

        task.setPreviewText(previewBuilder.build(task, task.getItems(), task.getContext()));
        taskRepository.saveAndFlush(task); // flush -> INSERT с уже заполненным public_id

        // Синхронизация курсов в той же транзакции
        courseService.syncTaskCourses(task.getId(), request.getCourseIds(), teacherId);

        return getById(task.getId());
    }

    @Transactional
    public TaskResponse update(Long id, TaskUpdateRequest request, Long teacherId) {
        Task task = findOwnedActiveTask(id, teacherId);

        ExamType examType = request.getExamType() == null ? ExamType.NONE : request.getExamType();
        // Пункты/материал и экзамен-поля нельзя менять, если задание назначено/решено.
        boolean itemsLocked = isContentLocked(task.getId());
        if (itemsLocked) {
            assertExamFieldsUnchanged(task, examType, request.getExamMechanicId());
        }
        ExamMechanic examMechanic = resolveMechanic(request.getExamMechanicId(), examType, false, task);
        TaskMechanic mechanic = request.getMechanic();
        validateExamOrGeneric(examMechanic, mechanic, request.getContext(), request.getItems());

        // Загруженное аудио: новый файл должен существовать (его мог удалить cleanup, пока форма была открыта),
        // а переставший использоваться старый — удаляется в конце, после записи нового context.
        UUID replacedAudioPublicId = audioFileService.extractUploadedPublicId(task.getContext());
        boolean audioReplaced = !Objects.equals(
                replacedAudioPublicId, audioFileService.extractUploadedPublicId(request.getContext()));
        if (audioReplaced) {
            audioFileService.assertAvailable(request.getContext());
        }

        // Загруженные картинки: новые должны существовать; переставшие использоваться —
        // удаляются в конце, после записи нового context (как у аудио).
        Set<UUID> replacedImagePublicIds = new LinkedHashSet<>(imageFileService.extractUploadedPublicIds(task.getContext()));
        Set<UUID> newImagePublicIds = new LinkedHashSet<>(imageFileService.extractUploadedPublicIds(request.getContext()));
        boolean imagesReplaced = !replacedImagePublicIds.equals(newImagePublicIds);
        if (imagesReplaced) {
            imageFileService.assertAvailable(List.copyOf(newImagePublicIds));
        }

        Set<Topic> topics = resolveTopics(request.getTopicIds());
        Set<TaskType> taskTypes = resolveTaskTypes(request.getTaskTypeIds());

        // Название и инструкция всегда обновляются
        task.setName(request.getName());
        task.setInstruction(request.getInstruction());
        // Источник — метаданное уровня названия/инструкции: правится даже у назначенного/решённого задания
        ResolvedSource resolvedSource = resolveSource(request.getSource(), request.getSourceUrl());
        task.setSource(resolvedSource.source());
        task.setSourceUrl(resolvedSource.sourceUrl());

        if (itemsLocked) {
            assertItemsUnchanged(task, request);
            // Расшифровку записи можно править всегда: контекст отличается от сохранённого только ею
            // (проверено в assertItemsUnchanged), поэтому записываем его и у заблокированного задания.
            if (!sameText(task.getContext(), request.getContext())) {
                task.setContext(request.getContext());
            }
        } else {
            task.setContext(request.getContext());

            // Полная замена списка пунктов: отсутствующие в запросе удаляются через orphanRemoval
            task.getItems().clear();
            List<TaskItem> newItems = mapItems(request.getItems());
            // Явная двусторонняя связь: task_id в БД NOT NULL; на managed-сущности cascade её не проставит сам
            newItems.forEach(i -> i.setTask(task));
            task.getItems().addAll(newItems);
            task.setPreviewText(previewBuilder.build(task, task.getItems(), task.getContext()));
        }

        task.setTopics(topics);
        task.setTaskTypes(taskTypes);
        // Состав типов в запросе заведомо активный (resolveTaskTypes), поэтому is_mixed
        // пересчитываем по нему; деактивация типа в справочнике обрабатывается TaskTypeService.
        task.setIsMixed(taskTypes.size() > 1);
        // Уровни — обязательный набор тегов (whole-list сеттер, см. TaskEntityTest),
        // тип экзамена — необязательное поле: null в запросе = обычное задание (NONE).
        task.setLevels(request.getLevels() == null ? Set.of() : request.getLevels());
        task.setMechanic(mechanic);

        // Экзамен-поля: снимок из механики (или очистка для обычного задания).
        task.setExamType(examType);
        task.setExamMechanic(examMechanic);
        task.setExamTaskNumber(examMechanic != null ? examMechanic.getExamTaskNumber() : null);
        task.setScoringModel(examMechanic != null ? examMechanic.getScoringModel() : null);
        task.setFormatVersion(examMechanic != null ? examMechanic.getFormatVersion() : null);

        // Родитель/потомок.
        Boolean isPrimary = request.getIsPrimary() == null ? Boolean.TRUE : request.getIsPrimary();
        task.setIsPrimary(isPrimary);
        task.setParentTask(resolveParentTask(isPrimary, request.getParentTaskId(), id));

        // Полная синхронизация курсов в той же транзакции
        courseService.syncTaskCourses(id, request.getCourseIds(), teacherId);

        // Заменить аудио можно только у задания без работ учеников (иначе context заблокирован),
        // значит старый файл больше никому не нужен. Проверка ссылок идёт в БД — новый context должен быть записан.
        if (replacedAudioPublicId != null && audioReplaced) {
            taskRepository.flush();
            audioFileService.deleteIfUnreferenced(replacedAudioPublicId);
        }

        // Картинки, исчезнувшие из нового context: удаляются, если на них больше нет ссылок.
        if (imagesReplaced) {
            taskRepository.flush();
            for (UUID replacedImagePublicId : replacedImagePublicIds) {
                if (!newImagePublicIds.contains(replacedImagePublicId)) {
                    imageFileService.deleteIfUnreferenced(replacedImagePublicId);
                }
            }
        }

        return taskMapper.toResponse(task);
    }

    /** Мягкое удаление: физическое удаление засорило бы БД, ссылки учеников — сломались бы. */
    @Transactional
    public void delete(Long id, Long teacherId) {
        // Проверку «не удалено» делает findOwnedActiveTask: повторный DELETE вернёт 404, а не 500.
        Task task = findOwnedActiveTask(id, teacherId);
        task.setDeletedAt(Instant.now());
        // Загруженное аудио удаляется, только если задание больше никому не нужно: по работам учеников
        // аудио продолжает играть. Проверка ссылок идёт в БД — soft delete должен быть записан.
        UUID audioPublicId = audioFileService.extractUploadedPublicId(task.getContext());
        if (audioPublicId != null) {
            taskRepository.flush();
            audioFileService.deleteIfUnreferenced(audioPublicId);
        }
        // Картинки: удаляются, если задание больше никому не нужно (по работам учеников
        // материал продолжает показываться — проверка ссылок в deleteIfUnreferenced).
        List<UUID> imagePublicIds = imageFileService.extractUploadedPublicIds(task.getContext());
        if (!imagePublicIds.isEmpty()) {
            taskRepository.flush();
            for (UUID imagePublicId : imagePublicIds) {
                imageFileService.deleteIfUnreferenced(imagePublicId);
            }
        }
    }

    // ---------- экзамен-механика / parent-child ----------

    private ExamMechanic resolveMechanic(Long examMechanicId, ExamType examType, boolean creating, Task existing) {
        if (examMechanicId == null) {
            if (examType != ExamType.NONE) {
                throw new InvalidRequestException("Для задания EGE/OGE нужно выбрать экзамен-механику");
            }
            return null;
        }
        if (examType == ExamType.NONE) {
            throw new InvalidRequestException("Для обычного задания (examType=NONE) механика не указывается");
        }
        ExamMechanic mechanic = examMechanicRepository.findByIdAndDeletedAtIsNull(examMechanicId)
                .orElseThrow(() -> new InvalidRequestException("Экзамен-механика не найдена: id=" + examMechanicId));
        if (mechanic.getExamType() != examType) {
            throw new InvalidRequestException("Тип экзамена задания не совпадает с типом механики");
        }
        boolean sameAsExisting = existing != null && existing.getExamMechanic() != null
                && existing.getExamMechanic().getId().equals(examMechanicId);
        if ((creating || !sameAsExisting) && mechanic.getStatus() != ExamMechanicStatus.ACTIVE) {
            throw new InvalidRequestException("Механика архивирована — нельзя использовать для новых заданий");
        }
        return mechanic;
    }

    /**
     * Состав пунктов (общий для экзамен- и обычных заданий) проверяет contentValidator,
     * дальше: для экзамен-заданий структуру проверяет только ExamFormatValidator (не общий
     * contentValidator), для обычных — contentValidator по механике.
     */
    private void validateExamOrGeneric(ExamMechanic examMechanic, TaskMechanic mechanic, String context, List<TaskItemRequest> items) {
        contentValidator.validateItems(mechanic, items);
        if (examMechanic != null) {
            formatValidatorRegistry.validate(examMechanic, context, items);
        } else {
            validateContent(mechanic, context, items);
        }
    }

    /**
     * Источник задания (миграция 044): код фиксированного варианта (FIPI / RESHU_EGE / OUR_SITE)
     * или имя «своего» варианта с обязательной ссылкой. Пусто/null = OUR_SITE («Наш сайт»).
     * У фиксированного варианта ссылка из запроса игнорируется (она каноническая, живёт на фронте).
     */
    static ResolvedSource resolveSource(String source, String sourceUrl) {
        String trimmedSource = source == null ? "" : source.trim();
        if (trimmedSource.isEmpty()) {
            return new ResolvedSource(TaskSource.OUR_SITE.name(), null);
        }
        if (TaskSource.fromName(trimmedSource) != null) {
            return new ResolvedSource(trimmedSource, null);
        }
        String trimmedUrl = sourceUrl == null ? "" : sourceUrl.trim();
        if (trimmedUrl.isEmpty()) {
            throw new InvalidRequestException("Для источника «" + trimmedSource + "» нужна ссылка");
        }
        try {
            java.net.URI uri = java.net.URI.create(trimmedUrl);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
            if (!scheme.equals("http") && !scheme.equals("https") || uri.getHost() == null) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException e) {
            throw new InvalidRequestException("Ссылка на источник должна начинаться с http:// или https://");
        }
        return new ResolvedSource(trimmedSource, trimmedUrl);
    }

    /** Нормализованный источник запроса: значение для tasks.source и tasks.source_url. */
    record ResolvedSource(String source, String sourceUrl) {
    }

    private Task resolveParentTask(Boolean isPrimary, Long parentTaskId, Long selfId) {
        boolean primary = isPrimary == null || isPrimary;
        if (primary) {
            if (parentTaskId != null) {
                throw new InvalidRequestException("Для primary-задания parentTaskId должен быть пустым");
            }
            return null;
        }
        if (parentTaskId == null) {
            throw new InvalidRequestException("Для дочернего задания (isPrimary=false) обязателен parentTaskId");
        }
        if (selfId != null && selfId.equals(parentTaskId)) {
            throw new InvalidRequestException("Задание не может быть родителем само себе");
        }
        Task parent = taskRepository.findWithRelationsById(parentTaskId)
                .orElseThrow(() -> new InvalidRequestException("Родительское задание не найдено: id=" + parentTaskId));
        if (parent.getDeletedAt() != null) {
            throw new InvalidRequestException("Родительское задание удалено");
        }
        if (!Boolean.TRUE.equals(parent.getIsPrimary())) {
            throw new InvalidRequestException("Родительское задание должно быть primary");
        }
        return parent;
    }

    private void assertExamFieldsUnchanged(Task task, ExamType requestedExamType, Long requestedMechanicId) {
        Long existingMechanicId = task.getExamMechanic() != null ? task.getExamMechanic().getId() : null;
        if (task.getExamType() != requestedExamType || !Objects.equals(existingMechanicId, requestedMechanicId)) {
            throw new InvalidRequestException("Задание уже назначено/решено — нельзя менять тип экзамена и механику.");
        }
    }

    private Task findActiveWithRelations(Long id) {
        Task task = taskRepository.findWithRelationsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Задание не найдено: id=" + id));
        if (task.getDeletedAt() != null) {
            throw new ResourceNotFoundException("Задание удалено: id=" + id);
        }
        return task;
    }

    /**
     * Задания в банке общие (читать может каждый), но редактировать и удалять может только автор
     * (админ может любое). Чужое задание возвращает 403 Forbidden
     * (AccessDeniedException → обработчик в GlobalExceptionHandler).
     */
    private Task findOwnedActiveTask(Long id, Long teacherId) {
        Task task = findActiveWithRelations(id);
        if (!task.getCreatedBy().getId().equals(teacherId) && !SecurityUtils.isAdmin()) {
            throw new AccessDeniedException("Редактировать и удалять задание может только его автор");
        }
        return task;
    }

    /** Есть ли у задания незавершённые назначения (см. UNFINISHED_STATUSES), без удалённых. */
    private boolean isAssigned(Long taskId) {
        return studentWorkRepository.existsByTaskIdAndDeletedAtIsNullAndStatusIn(taskId, UNFINISHED_STATUSES);
    }

    /** Есть ли у задания сдачи (COMPLETED); удалённое назначение не отменяет факта решения. */
    private boolean isSolved(Long taskId) {
        return studentWorkRepository.existsByTaskIdAndStatus(taskId, TaskAssignmentStatus.COMPLETED);
    }

    /** Контент защищён, если задание кому-то назначено или уже кем-то решено. */
    private boolean isContentLocked(Long taskId) {
        return isAssigned(taskId) || isSolved(taskId);
    }

    /**
     * Сравнение «содержательных» полей запроса с текущим состоянием задания при заблокированных
     * пунктах (задание назначено/решено): отличие контекста или пунктов — 400.
     * Название и инструкция всегда разрешены к изменению. Метаданные (теги) менять разрешаем.
     * Расшифровка записи (tasks.context.transcript) тоже разрешена всегда: контекст сверяется
     * без неё, остальные поля контекста должны совпасть (sameContext).
     * Пустая строка и null эквивалентны (фронт шлёт orNull).
     */
    private void assertItemsUnchanged(Task task, TaskUpdateRequest request) {
        String violation = null;
        if (!sameContext(task.getContext(), request.getContext())) {
            violation = "текст задания";
        } else if (!sameItems(task.getItems(), request.getItems())) {
            violation = "пункты и ответы задания";
        }
        if (violation != null) {
            throw new InvalidRequestException(
                    "Задание уже назначено ученикам или решено — нельзя менять " + violation + ".");
        }
    }

    private static boolean sameText(String stored, String incoming) {
        String a = stored == null ? "" : stored.trim();
        String b = incoming == null ? "" : incoming.trim();
        return a.equals(b);
    }

    /**
     * Контекст совпадает без учёта расшифровки записи: tasks.context.transcript можно править всегда,
     * даже у назначенного задания. Остальные поля контекста сравниваются как JSON (порядок ключей
     * и пробелы не значимы, как в sameJson); изменение любого из них или битый JSON — не совпадение.
     */
    static boolean sameContext(String stored, String incoming) {
        String a = stored == null ? "" : stored.trim();
        String b = incoming == null ? "" : incoming.trim();
        if (a.equals(b)) {
            return true;
        }
        try {
            JsonNode storedNode = CONTENT_MAPPER.readTree(a.isEmpty() ? "null" : a);
            JsonNode incomingNode = CONTENT_MAPPER.readTree(b.isEmpty() ? "null" : b);
            if (storedNode instanceof ObjectNode storedObject && incomingNode instanceof ObjectNode incomingObject) {
                storedObject.remove("transcript");
                incomingObject.remove("transcript");
            }
            return storedNode.equals(incomingNode);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            return false;
        }
    }

    /** Сопоставление пунктов по позиции: состав, prompt, ответ и content должны совпадать. */
    private static boolean sameItems(List<TaskItem> stored, List<TaskItemRequest> incoming) {
        if (stored.size() != incoming.size()) {
            return false;
        }
        for (int i = 0; i < stored.size(); i++) {
            TaskItem current = stored.get(i);
            TaskItemRequest next = incoming.get(i);
            if (!sameText(current.getPrompt(), next.getPrompt())
                    || !sameText(current.getCorrectAnswer(), next.getCorrectAnswer())
                    || !sameJson(current.getData(), next.getData())) {
                return false;
            }
        }
        return true;
    }

    /**
     * content — JSONB-строка: сравниваем как JSON (порядок ключей и пробелы не значимы),
     * некорректный JSON сравниваем как текст (валидатор к этому моменту уже прошёл).
     */
    private static boolean sameJson(String stored, String incoming) {
        String a = stored == null ? "" : stored.trim();
        String b = incoming == null ? "" : incoming.trim();
        if (a.equals(b)) {
            return true;
        }
        try {
            return CONTENT_MAPPER.readTree(a.isEmpty() ? "null" : a)
                    .equals(CONTENT_MAPPER.readTree(b.isEmpty() ? "null" : b));
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            return false;
        }
    }

    private static final com.fasterxml.jackson.databind.ObjectMapper CONTENT_MAPPER =
            new com.fasterxml.jackson.databind.ObjectMapper();

    /**
     * Валидация JSONB-контента до записи в БД (InvalidRequestException → 400 Bad Request).
     * Форматы описаны в README; без этой проверки битый JSON попадал бы в tasks.context / task_items.content.
     */
    private void validateContent(TaskMechanic mechanic, String contextJson, List<TaskItemRequest> items) {
        contentValidator.validateContext(contextJson, mechanic, items);
        items.forEach(item -> contentValidator.validateItem(item, mechanic));
    }

    private List<TaskItem> mapItems(List<TaskItemRequest> requests) {
        List<TaskItem> items = new ArrayList<>();
        int pos = 0;
        for (TaskItemRequest r : requests) {
            TaskItem item = taskMapper.toEntity(r);
            item.setPosition(pos++);
            items.add(item);
        }
        return items;
    }

    /** Soft-deleted темы и типы нельзя привязывать к заданиям. */
    private Set<Topic> resolveTopics(Set<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return new LinkedHashSet<>(); // темы опциональны
        }
        List<Topic> found = topicRepository.findAllByIdInAndDeletedAtIsNull(new ArrayList<>(ids));
        if (found.size() != ids.size()) {
            throw new InvalidRequestException("Некоторые темы не найдены или удалены");
        }
        return new LinkedHashSet<>(found);
    }

    private Set<TaskType> resolveTaskTypes(Set<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            throw new InvalidRequestException("Задание должно иметь хотя бы один тип");
        }
        List<TaskType> found = taskTypeRepository.findAllByIdInAndDeletedAtIsNull(new ArrayList<>(ids));
        if (found.size() != ids.size()) {
            throw new InvalidRequestException("Некоторые типы заданий не найдены или удалены");
        }
        if (found.stream().anyMatch(t -> !Boolean.TRUE.equals(t.getIsActive()))) {
            throw new InvalidRequestException("Нельзя использовать отключенные типы заданий");
        }
        return new LinkedHashSet<>(found);
    }
}
