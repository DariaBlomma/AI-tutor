package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskCourseIdsRequest;
import com.aitutor.backend.dto.task.TaskCreateRequest;
import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.dto.task.TaskResponse;
import com.aitutor.backend.dto.task.TaskSummaryResponse;
import com.aitutor.backend.dto.task.TaskUpdateRequest;
import com.aitutor.backend.dto.task.TaskAssignmentDto;
import com.aitutor.backend.dto.task.TaskUsageResponse;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.ItemType;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.entities.Topic;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.helpers.PublicIdGenerator;
import com.aitutor.backend.mappers.TaskMapper;
import com.aitutor.backend.services.course.CourseService;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.TopicRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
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
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepository taskRepository;
    private final TopicRepository topicRepository;
    private final TaskTypeRepository taskTypeRepository;
    private final UserRepository userRepository;
    private final StudentWorkRepository studentWorkRepository;
    private final TaskMapper taskMapper;
    private final CourseService courseService;
    private final TaskPreviewBuilder previewBuilder;
    private final TaskContentValidator contentValidator;
    private final PublicIdGenerator publicIdGenerator;

    /**
     * Лёгкий список банка заданий: без контента (items), только мета + превью.
     * Поддерживает фильтры: тип задания (строгий/с смешанными) и поиск по name/publicId.
     * Против N+1: сначала берём только id спецификацией, затем одним запросом грузим полный граф
     * (topics, taskTypes, items) через EntityGraph — итого 2 запроса вместо 1+3N.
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
     * Серверная пагинация банка заданий: та же спецификация фильтров, но полный граф
     * (topics, taskTypes, items) дотягивается только для id текущей страницы — 2 запроса на страницу.
     */
    @Transactional(readOnly = true)
    public Page<TaskSummaryResponse> getAllPaged(Long taskTypeId, boolean includeMixed, String search,
                                                 ItemType itemType, java.util.List<CefrLevel> levels, ExamType examType,
                                                 List<Long> courseIds,
                                                 int page, int size, Long teacherId) {
        Specification<Task> spec = buildSpec(taskTypeId, includeMixed, search)
                .and(TaskSpecifications.byItemType(itemType))
                .and(TaskSpecifications.byLevels(levels))
                .and(TaskSpecifications.byExamType(examType))
                .and(TaskSpecifications.byCourses(courseIds));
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

        validateContent(request.getContext(), request.getItems());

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
                .createdBy(teacher)
                .topics(topics)
                .taskTypes(taskTypes)
                // Бизнес-правило: больше одного типа => задание "смешанное"
                .isMixed(taskTypes.size() > 1)
                .levels(request.getLevels() == null ? new HashSet<>() : new HashSet<>(request.getLevels()))
                .examType(request.getExamType() == null ? ExamType.NONE : request.getExamType())
                .items(items)
                .build();

        // Явная двусторонняя связь item -> task (task_id NOT NULL в БД)
        items.forEach(i -> i.setTask(task));

        task.setPreviewText(previewBuilder.build(task.getItems()));
        taskRepository.saveAndFlush(task); // flush -> INSERT с уже заполненным public_id

        // Синхронизация курсов в той же транзакции
        courseService.syncTaskCourses(task.getId(), request.getCourseIds(), teacherId);

        return getById(task.getId());
    }

    @Transactional
    public TaskResponse update(Long id, TaskUpdateRequest request, Long teacherId) {
        Task task = findOwnedActiveTask(id, teacherId);

        validateContent(request.getContext(), request.getItems());

        Set<Topic> topics = resolveTopics(request.getTopicIds());
        Set<TaskType> taskTypes = resolveTaskTypes(request.getTaskTypeIds());

        // Название и инструкция всегда редактируемые. Пункты и текст материала нельзя менять,
        // если задание кому-то назначено или уже кем-то решено: ученик видел именно эти
        // формулировки и ответы. Разрешаем только метаданные (теги). Механику менять нельзя всегда.
        boolean itemsLocked = isContentLocked(task.getId());
        // Название и инструкция всегда обновляются
        task.setName(request.getName());
        task.setInstruction(request.getInstruction());

        if (itemsLocked) {
            assertItemsUnchanged(task, request);
        } else {
            task.setContext(request.getContext());

            // Полная замена списка пунктов: отсутствующие в запросе удаляются через orphanRemoval
            task.getItems().clear();
            List<TaskItem> newItems = mapItems(request.getItems());
            // Явная двусторонняя связь: task_id в БД NOT NULL; на managed-сущности cascade её не проставит сам
            newItems.forEach(i -> i.setTask(task));
            task.getItems().addAll(newItems);
            task.setPreviewText(previewBuilder.build(task.getItems()));
        }

        task.setTopics(topics);
        task.setTaskTypes(taskTypes);
        // Состав типов в запросе заведомо активный (resolveTaskTypes), поэтому is_mixed
        // пересчитываем по нему; деактивация типа в справочнике обрабатывается TaskTypeService.
        task.setIsMixed(taskTypes.size() > 1);
        // Уровни — обязательный набор тегов (whole-list сеттер, см. TaskEntityTest),
        // тип экзамена — необязательное поле: null в запросе очищает значение (edit in place).
        task.setLevels(request.getLevels() == null ? Set.of() : request.getLevels());
        task.setExamType(request.getExamType() == null ? ExamType.NONE : request.getExamType());

        // Полная синхронизация курсов в той же транзакции
        courseService.syncTaskCourses(id, request.getCourseIds(), teacherId);

        return taskMapper.toResponse(task);
    }

    /** Мягкое удаление: физическое удаление засорило бы БД, ссылки учеников — сломались бы. */
    @Transactional
    public void delete(Long id, Long teacherId) {
        // Проверку «не удалено» делает findOwnedActiveTask: повторный DELETE вернёт 404, а не 500.
        Task task = findOwnedActiveTask(id, teacherId);
        task.setDeletedAt(Instant.now());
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
     * Задания в банке общие (читать может каждый), но редактировать и удалять может только автор.
     * Чужое задание возвращает 403 Forbidden (AccessDeniedException → обработчик в GlobalExceptionHandler).
     */
    private Task findOwnedActiveTask(Long id, Long teacherId) {
        Task task = findActiveWithRelations(id);
        if (!task.getCreatedBy().getId().equals(teacherId)) {
            throw new AccessDeniedException("Редактировать и удалять задание может только его автор");
        }
        return task;
    }

    /** Есть ли у задания незавершённые назначения (ASSIGNED / IN_PROGRESS), без удалённых. */
    private boolean isAssigned(Long taskId) {
        return studentWorkRepository.existsByTaskIdAndDeletedAtIsNullAndStatusIn(
                taskId, Set.of(TaskAssignmentStatus.ASSIGNED, TaskAssignmentStatus.IN_PROGRESS));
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
     * Пустая строка и null эквивалентны (фронт шлёт orNull).
     */
    private void assertItemsUnchanged(Task task, TaskUpdateRequest request) {
        String violation = null;
        if (!sameText(task.getContext(), request.getContext())) {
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

    /** Сопоставление пунктов по позиции: состав, механика, prompt, ответ и content должны совпадать. */
    private static boolean sameItems(List<TaskItem> stored, List<TaskItemRequest> incoming) {
        if (stored.size() != incoming.size()) {
            return false;
        }
        for (int i = 0; i < stored.size(); i++) {
            TaskItem current = stored.get(i);
            TaskItemRequest next = incoming.get(i);
            if (current.getItemType() != next.getItemType()
                    || !sameText(current.getPrompt(), next.getPrompt())
                    || !sameText(current.getCorrectAnswer(), next.getCorrectAnswer())
                    || !sameJson(current.getContent(), next.getContent())) {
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
    private void validateContent(String contextJson, List<TaskItemRequest> items) {
        contentValidator.validateContext(contextJson, items);
        items.forEach(contentValidator::validateItem);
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
