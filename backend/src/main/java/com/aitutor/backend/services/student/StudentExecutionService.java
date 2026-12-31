package com.aitutor.backend.services.student;

import com.aitutor.backend.dto.report.WorkItemAnswerDto;
import com.aitutor.backend.dto.report.WorkReportDetailDto;
import com.aitutor.backend.dto.speaking.WorkReviewDto;
import com.aitutor.backend.dto.student.StudentItemProgressDto;
import com.aitutor.backend.dto.student.StudentSubmitAnswerRequest;
import com.aitutor.backend.dto.student.StudentSubmitAnswerResponse;
import com.aitutor.backend.dto.student.StudentSubmitMatchingRequest;
import com.aitutor.backend.dto.student.StudentSubmitMatchingResponse;
import com.aitutor.backend.dto.student.StudentTaskItemDto;
import com.aitutor.backend.dto.student.StudentWorkCompleteResponse;
import com.aitutor.backend.dto.student.StudentWorkDetailResponse;
import com.aitutor.backend.dto.student.StudentWorkSummaryResponse;
import com.aitutor.backend.dto.tasktype.TaskTypeResponse;
import com.aitutor.backend.dto.topic.TopicResponse;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.entities.Topic;
import com.aitutor.backend.entities.WorkReview;
import com.aitutor.backend.enums.ItemProgressStatus;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.StudentWorkItemProgressRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.services.student.checking.AnswerChecker;
import com.aitutor.backend.services.student.checking.CheckResult;
import com.aitutor.backend.services.speaking.SpeakingReviewService;
import com.aitutor.backend.services.audio.WorkRecordingService;
import com.aitutor.backend.services.task.TaskItemAnswers;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Экран выполнения задания учеником: жизненный цикл работы start → submit* → complete.
 * Безопасность: correctAnswer НИКОГДА не попадает в ответ клиенту — эталонные ответы
 * остаются на бэкенде и передаются только ИИ (сервер-сервер, Этап 4). Так же ученику не
 * отдаётся расшифровка записи диктора (tasks.context.transcript): задание выполняется на слух,
 * текст расшифровки приходит только в отчёте. Проверку ответа
 * выполняет бэкенд через стратегию {@link AnswerChecker} (сейчас ExactMatchChecker,
 * позже — AI-реализация того же интерфейса без изменения контракта).
 */
@Service
@RequiredArgsConstructor
public class StudentExecutionService {

    /** Бизнес-лимит подсказок на один пункт (формат Word Formation). */
    private static final int MAX_HINTS = 2;

    /** Максимальное количество попыток на один пункт. */
    private static final int MAX_ATTEMPTS = 3;

    /** Потолок длительности записи ответа, который сохраняем (секунды): устные ответы длятся минуты. */
    private static final int MAX_RECORDING_SECONDS = 3600;

    private final StudentWorkRepository studentWorkRepository;
    private final StudentWorkItemProgressRepository progressRepository;
    private final List<AnswerChecker> checkers;
    private final TaskItemAnswers taskItemAnswers;
    private final SpeakingReviewService speakingReviewService;
    private final ObjectMapper objectMapper;
    private final WorkRecordingService workRecordingService;

    /**
     * Старт выполнения: ASSIGNED → IN_PROGRESS, startedAt фиксируется один раз.
     * Идемпотентно: повторный вызов для IN_PROGRESS просто возвращает карточку.
     * Строки прогресса создаются лениво при первом submit по пункту.
     */
    @Transactional
    public StudentWorkDetailResponse start(Long studentId, Long workId) {
        StudentWork work = loadOwnedWork(studentId, workId);
        assertNotTerminal(work);
        if (work.getStatus() == TaskAssignmentStatus.ASSIGNED) {
            work.setStatus(TaskAssignmentStatus.IN_PROGRESS);
            work.setStartedAt(Instant.now());
            studentWorkRepository.save(work);
        }
        return buildDetail(work);
    }

    /** Полный контент работы (без правильных ответов) + текущий прогресс по пунктам. */
    @Transactional(readOnly = true)
    public StudentWorkDetailResponse getDetail(Long studentId, Long workId) {
        return buildDetail(loadOwnedWork(studentId, workId));
    }

    /**
     * Фиксация результата проверки одного пункта: клиент присылает только ответ ученика
     * (+ опционально hintsUsed — будущий канал от ИИ-флоу), вердикт выносит бэкенд
     * (ExactMatchChecker; позже — та же точка входа для ИИ).
     * Повторная сдача по уже решённому пункту запрещена (409): решение финально,
     * попытки/статистика не мутируются задним числом.
     * При верном ответе — SOLVED; при исчерпании лимита подсказок и неверном ответе — FAILED.
     */
    @Transactional
    public StudentSubmitAnswerResponse submit(Long studentId, Long workId, Long taskItemId,
                                              StudentSubmitAnswerRequest request) {
        StudentWork work = loadOwnedWork(studentId, workId);
        assertNotTerminal(work);
        TaskItem item = findItem(work, taskItemId);

        int hintsUsed = clampHints(request.getHintsUsed());
        StudentWorkItemProgress progress = findOrCreateProgress(work, item);

        // Пункт уже закрыт — защита от повторных попыток: решение финально.
        if (progress.getStatus() == ItemProgressStatus.SOLVED
                || progress.getStatus() == ItemProgressStatus.FAILED) {
            throw new ConflictException("Пункт уже закрыт, повторная сдача невозможна");
        }

        CheckResult result = pickChecker(item).check(item, request.getAnswer());

        int attempts = progress.getAnswerAttempts() + 1;
        progress.setAnswerAttempts(attempts);
        // Подсказки монотонны: берём максимум из переданного и уже учтённого.
        progress.setHintsGiven(Math.max(hintsUsed, nullToZero(progress.getHintsGiven())));
        // ВАЖНО: пишем именно ответ ученика (нормализованный), никогда не эталон —
        // иначе countFinalErrors в отчётах перестанет видеть ошибки.
        progress.setStudentAnswer(result.normalizedStudentAnswer());

        boolean hintLimitReached = progress.getHintsGiven() >= MAX_HINTS;
        boolean attemptLimitReached = attempts >= MAX_ATTEMPTS;
        if (result.correct()) {
            progress.setStatus(ItemProgressStatus.SOLVED);
            progress.setFirstTryCorrect(attempts == 1);
            progress.setSolvedAt(Instant.now());
        } else if (hintLimitReached || attemptLimitReached) {
            // Исчерпан лимит подсказок или попыток, ответ неверный — пункт закрываем как FAILED.
            progress.setStatus(ItemProgressStatus.FAILED);
            progress.setSolvedAt(Instant.now());
        } else {
            progress.setStatus(ItemProgressStatus.IN_PROGRESS);
        }
        saveProgress(progress);

        return StudentSubmitAnswerResponse.builder()
                .taskItemId(item.getId())
                .correct(result.correct())
                .status(progress.getStatus())
                .attemptsCount(progress.getAnswerAttempts())
                .hintsGiven(progress.getHintsGiven())
                // Сколько подсказок ещё можно запросить (0 — лимит исчерпан, дальше reveal).
                .hintsRemaining(Math.max(0, MAX_HINTS - progress.getHintsGiven()))
                .allItemsSolved(isAllSolved(work))
                .build();
    }

    /**
     * Сдача ответа по всему matching-заданию одной строкой пар «1A 2B …» (один шаг на всё задание):
     * цифра — позиция пункта (1..N), буква — выбранный вариант. Бэкенд сверяет каждый ответ
     * с эталоном пункта (data.correctAnswer через TaskItemAnswers) и пишет прогресс
     * по всем открытым пунктам сразу. Уже закрытые пункты не мутируются;
     * повторная сдача возможна, пока открыт хотя бы один пункт.
     */
    @Transactional
    public StudentSubmitMatchingResponse submitMatching(Long studentId, Long workId,
                                                        StudentSubmitMatchingRequest request) {
        StudentWork work = loadOwnedWork(studentId, workId);
        assertNotTerminal(work);
        List<TaskItem> items = sortedItems(work);
        TaskMechanic mechanic = work.getTask().getMechanic();
        if (items.isEmpty() || mechanic != TaskMechanic.MATCHING) {
            throw new InvalidRequestException("Сдача одной строкой доступна только для заданий Matching");
        }
        Map<Integer, String> answers = parseMatchingPairs(request.getAnswer(), items.size());

        boolean allCorrect = true;
        boolean anyOpen = false;
        int attemptsCount = 0;
        for (int i = 0; i < items.size(); i++) {
            TaskItem item = items.get(i);
            // «Лишнее» утверждение (без эталона) не участвует в прогрессе вообще:
            // единица прогресса matching — пара (утверждение с эталоном).
            if (taskItemAnswers.expectedAnswer(item) == null) {
                // Букву для «лишнего» сохраняем для отчёта без проверки: реальный ввод ученика
                // («6E» при опечатке в номере) должен быть виден в разборе, а не пропадать.
                String extraLetter = answers.get(i + 1);
                if (extraLetter != null) {
                    StudentWorkItemProgress extraProgress = findOrCreateProgress(work, item);
                    extraProgress.setStudentAnswer(extraLetter);
                    if (extraProgress.getStatus() == ItemProgressStatus.NOT_STARTED) {
                        extraProgress.setStatus(ItemProgressStatus.IN_PROGRESS);
                    }
                    saveProgress(extraProgress);
                }
                continue;
            }
            StudentWorkItemProgress progress = findOrCreateProgress(work, item);
            if (progress.getStatus() == ItemProgressStatus.SOLVED
                    || progress.getStatus() == ItemProgressStatus.FAILED) {
                continue; // закрытые пункты не перепроверяем и не мутируем
            }
            anyOpen = true;
            CheckResult result = pickChecker(item).check(item, answers.get(i + 1));

            int attempts = progress.getAnswerAttempts() + 1;
            progress.setAnswerAttempts(attempts);
            // ВАЖНО: пишем ответ ученика, никогда не эталон — иначе countFinalErrors в отчётах
            // перестанет видеть ошибки.
            progress.setStudentAnswer(result.normalizedStudentAnswer());
            if (result.correct()) {
                progress.setStatus(ItemProgressStatus.SOLVED);
                progress.setFirstTryCorrect(attempts == 1);
                progress.setSolvedAt(Instant.now());
            } else if (attempts >= MAX_ATTEMPTS) {
                progress.setStatus(ItemProgressStatus.FAILED);
                progress.setSolvedAt(Instant.now());
            } else {
                progress.setStatus(ItemProgressStatus.IN_PROGRESS);
            }
            saveProgress(progress);
            attemptsCount = Math.max(attemptsCount, attempts);
            allCorrect = allCorrect && result.correct();
        }
        if (!anyOpen) {
            throw new ConflictException("Все пункты уже закрыты, повторная сдача невозможна");
        }

        return StudentSubmitMatchingResponse.builder()
                .correct(allCorrect)
                .attemptsCount(attemptsCount)
                .allItemsSolved(isAllSolved(work))
                .build();
    }

    /**
     * «1A 2B …» -> {номер утверждения: буква говорящего}. Пара — цифра (номер утверждения
     * 1..N) + буква, разделитель — пробел; номера не повторяются и указывают на существующие
     * утверждения. Пары не обязаны покрывать все утверждения: токен на «лишнее» сохраняется
     * в отчёт, пропущенная пара остаётся без ответа.
     */
    private Map<Integer, String> parseMatchingPairs(String answer, int itemCount) {
        if (answer == null || answer.isBlank()) {
            throw new InvalidRequestException(
                    "matching: ответ обязателен — пары «цифра+буква» через пробел (например 1A 2B 3C)");
        }
        Map<Integer, String> byPosition = new java.util.HashMap<>();
        for (String token : answer.trim().split("\\s+")) {
            if (!token.matches("\\d+[A-Za-z]")) {
                throw new InvalidRequestException(
                        "matching: пара «" + token + "» должна быть «цифра+буква» (например 1A)");
            }
            int position = Integer.parseInt(token.substring(0, token.length() - 1));
            String letter = token.substring(token.length() - 1).toUpperCase();
            if (position < 1 || position > itemCount) {
                throw new InvalidRequestException(
                        "matching: номер " + position + " вне диапазона 1–" + itemCount);
            }
            if (byPosition.put(position, letter) != null) {
                throw new InvalidRequestException("matching: номер " + position + " повторяется");
            }
        }
        return byPosition;
    }

    /** Эталон (data.correctAnswer) студенту не отдаётся — вырезаем из JSON-спецификации пункта. */
    private String stripCorrectAnswer(String dataJson) {
        return withoutField(dataJson, "correctAnswer");
    }

    /**
     * Расшифровка записи диктора (context.transcript) ученику при выполнении не отдаётся: аудио
     * слушают на слух, текст расшифровки приходит только в отчёте ({@link #getWorkReport}).
     * В любом варианте выполнения — и в тренировке, и в контрольной.
     */
    private String stripTranscript(String contextJson) {
        return withoutField(contextJson, "transcript");
    }

    /**
     * JSON-объект без поля field. Всё, что не разобралось в объект (сломанный JSON, массив),
     * ученику не отдаётся вовсе — вырезать поле из такого нельзя, и оно может остаться внутри.
     */
    private String withoutField(String json, String field) {
        if (json == null || json.isBlank()) {
            return json;
        }
        try {
            JsonNode node = objectMapper.readTree(json);
            if (!node.isObject()) {
                return null;
            }
            ((ObjectNode) node).remove(field);
            return objectMapper.writeValueAsString(node);
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Сдача работы ручной проверки на проверку без записи (аудио сдано вне сайта либо запись
     * в браузере недоступна): ASSIGNED / IN_PROGRESS → PENDING_REVIEW. Повторная сдача запрещена (409) —
     * работу завершит проверка учителя.
     */
    @Transactional
    public StudentWorkDetailResponse submitForReview(Long studentId, Long workId) {
        return submitForReview(studentId, workId, null, null);
    }

    /**
     * Сдача на проверку с записью устного ответа из браузера: файл сохраняется и привязывается
     * к работе, расшифровка ставится в очередь — всё в одной транзакции со сдачей. Запись принимается
     * только для заданий с устным ответом (письмо и эссе сдаются без неё).
     */
    @Transactional
    public StudentWorkDetailResponse submitForReview(Long studentId, Long workId, MultipartFile recording,
                                                      Integer durationSeconds) {
        StudentWork work = loadOwnedWork(studentId, workId);
        assertNotTerminal(work);
        TaskMechanic mechanic = work.getTask().getMechanic();
        if (!mechanic.isManualReview()) {
            throw new InvalidRequestException("Сдать на проверку можно только устное задание");
        }
        if (recording != null && !mechanic.isRecordedAnswer()) {
            throw new InvalidRequestException("Это задание сдаётся на проверку без записи");
        }
        if (work.getStatus() != TaskAssignmentStatus.ASSIGNED
                && work.getStatus() != TaskAssignmentStatus.IN_PROGRESS) {
            throw new ConflictException("Работа уже сдана или выполнена, текущий статус: " + work.getStatus());
        }
        if (recording != null) {
            workRecordingService.attachRecording(work, recording, normalizeDuration(durationSeconds), studentId);
        }
        work.setStatus(TaskAssignmentStatus.PENDING_REVIEW);
        studentWorkRepository.save(work);
        return buildDetail(work);
    }

    /** Длительность записи сообщает браузер: нулевые и отрицательные значения не сохраняем. */
    private static Integer normalizeDuration(Integer durationSeconds) {
        return durationSeconds == null || durationSeconds <= 0 ? null
                : Math.min(durationSeconds, MAX_RECORDING_SECONDS);
    }

    /**
     * Завершение работы: статус COMPLETED, completedAt, агрегированная статистика
     * в student_work (first_try_correct / correct_after_hints / total_hints_given).
     * Разрешено только когда ВСЕ пункты закрыты (SOLVED или FAILED) — флага force нет.
     * Идемпотентно: повторный вызов возвращает уже сохранённую статистику.
     */
    @Transactional
    public StudentWorkCompleteResponse complete(Long studentId, Long workId) {
        StudentWork work = loadOwnedWork(studentId, workId);
        assertNotTerminal(work);

        if (work.getStatus() == TaskAssignmentStatus.COMPLETED) {
            return toCompleteResponse(work);
        }
        if (work.getStatus() != TaskAssignmentStatus.IN_PROGRESS) {
            throw new ConflictException("Нельзя завершить работу со статусом " + work.getStatus());
        }
        // Устные задания завершаются проверкой учителя (SpeakingReviewService.saveReview),
        // пунктов-прогрессов у них нет — обычное «Завершить» проходило бы мимо проверки.
        if (work.getTask().getMechanic().isManualReview()) {
            throw new ConflictException("Устная работа завершается проверкой учителя");
        }

        // Завершение проверяется по «единицам прогресса»: для matching — пары (утверждения
        // с эталоном), «лишние» не участвуют; для остальных форматов — все пункты.
        List<TaskItem> items = sortedItems(work).stream()
                .filter(taskItemAnswers::countsTowardsProgress)
                .toList();
        Map<Long, StudentWorkItemProgress> byItemId = progressByItem(work.getId());
        long completed = items.stream()
                .map(i -> byItemId.get(i.getId()))
                .filter(p -> p != null && (p.getStatus() == ItemProgressStatus.SOLVED
                        || p.getStatus() == ItemProgressStatus.FAILED))
                .count();
        if (completed < items.size()) {
            throw new ConflictException(
                    "Нельзя завершить работу: завершено %d из %d пунктов".formatted(completed, items.size()));
        }

        List<StudentWorkItemProgress> solvedProgresses = items.stream()
                .map(i -> byItemId.get(i.getId()))
                .toList();
        work.setStatus(TaskAssignmentStatus.COMPLETED);
        work.setCompletedAt(Instant.now());
        work.setFirstTryCorrect((int) solvedProgresses.stream()
                .filter(p -> Boolean.TRUE.equals(p.getFirstTryCorrect())).count());
        work.setCorrectAfterHints((int) solvedProgresses.stream()
                .filter(p -> !Boolean.TRUE.equals(p.getFirstTryCorrect())).count());
        work.setTotalHintsGiven(solvedProgresses.stream()
                .mapToInt(p -> nullToZero(p.getHintsGiven())).sum());
        studentWorkRepository.save(work);

        return toCompleteResponse(work);
    }

    /**
     * Итог работы для экрана «Результаты» ученика: готовые агрегаты из student_work
     * (записаны при complete) + длительность решения. Для незавершённой работы
     * статистика считается по текущему прогрессу, durationSeconds = null.
     */
    @Transactional(readOnly = true)
    public StudentWorkSummaryResponse getSummary(Long studentId, Long workId) {
        StudentWork work = loadOwnedWork(studentId, workId);

        List<TaskItem> items = sortedItems(work);
        Map<Long, StudentWorkItemProgress> byItemId = progressByItem(work.getId());
        List<StudentWorkItemProgress> progresses = items.stream()
                .map(i -> byItemId.get(i.getId()))
                .filter(java.util.Objects::nonNull)
                .toList();

        int totalItems = items.size();
        int solvedItems = (int) progresses.stream()
                .filter(p -> p.getStatus() == ItemProgressStatus.SOLVED).count();
        int firstTryCorrect;
        int correctAfterHints;
        int totalHintsGiven;
        if (work.getStatus() == TaskAssignmentStatus.COMPLETED) {
            // Доверяем сохранённым при complete агрегатам — они финальны.
            firstTryCorrect = nullToZero(work.getFirstTryCorrect());
            correctAfterHints = nullToZero(work.getCorrectAfterHints());
            totalHintsGiven = nullToZero(work.getTotalHintsGiven());
        } else {
            firstTryCorrect = (int) progresses.stream()
                    .filter(p -> Boolean.TRUE.equals(p.getFirstTryCorrect())).count();
            correctAfterHints = (int) progresses.stream()
                    .filter(p -> p.getStatus() == ItemProgressStatus.SOLVED)
                    .filter(p -> !Boolean.TRUE.equals(p.getFirstTryCorrect())).count();
            totalHintsGiven = progresses.stream()
                    .mapToInt(p -> nullToZero(p.getHintsGiven())).sum();
        }

        Long durationSeconds = (work.getStartedAt() != null && work.getCompletedAt() != null)
                ? work.getCompletedAt().getEpochSecond() - work.getStartedAt().getEpochSecond()
                : null;

        return StudentWorkSummaryResponse.builder()
                .workId(work.getId())
                .taskName(work.getTask().getName())
                .status(work.getStatus())
                .startedAt(work.getStartedAt())
                .completedAt(work.getCompletedAt())
                .durationSeconds(durationSeconds)
                .totalItems(totalItems)
                .solvedItems(solvedItems)
                .firstTryCorrect(firstTryCorrect)
                .correctAfterHints(correctAfterHints)
                .totalHintsGiven(totalHintsGiven)
                .build();
    }

    /**
     * Детали выполненной работы для студента: текст задания с эталонами + ответы ученика.
     * Только COMPLETED — на другую работу 409.
     */
    @Transactional(readOnly = true)
    public WorkReportDetailDto getWorkReport(Long studentId, Long workId) {
        StudentWork work = loadOwnedWork(studentId, workId);
        if (work.getStatus() != TaskAssignmentStatus.COMPLETED) {
            throw new ConflictException("Детали доступны только для выполненных или просроченных работ. Текущий статус: "
                    + work.getStatus());
        }
        Task task = work.getTask();
        List<StudentWorkItemProgress> progresses = progressRepository.findByWorkIdWithItem(workId);

        // Разбор по позициям — из пунктов задания: полная нумерация 1..N даже для «лишних»
        // утверждений без строки прогресса (старые сдачи); у «лишних» correctAnswer = null —
        // фронт пометит их бейджем «Лишнее». Ошибки — по парам (пары − совпавшие).
        Map<Long, StudentWorkItemProgress> progressByItemId = progresses.stream()
                .collect(Collectors.toMap(p -> p.getTaskItem().getId(), Function.identity()));
        List<WorkItemAnswerDto> items = task.getItems().stream()
                .sorted(Comparator.comparing(TaskItem::getPosition,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .map(item -> toItemAnswer(progressByItemId.get(item.getId()), item))
                .toList();
        int errors;
        if (task.getMechanic() == TaskMechanic.MATCHING) {
            List<StudentWorkItemProgress> pairsProgresses = progresses.stream()
                    .filter(p -> taskItemAnswers.countsTowardsProgress(p.getTaskItem()))
                    .toList();
            errors = pairsProgresses.size() - taskItemAnswers.countCorrectAnswers(pairsProgresses);
        } else {
            errors = countFinalErrors(progresses);
        }

        // Баллы устных работ выставляет учитель (work_reviews), авто-подсчёта для них нет;
        // без сохранённой проверки score/maxScore остаются null.
        Integer score = null;
        Integer maxScore = null;
        WorkReviewDto speakingReview = null;
        if (task.getMechanic().isManualReview()) {
            java.util.Optional<WorkReview> review = speakingReviewService.findReview(workId);
            if (review.isPresent()) {
                speakingReview = speakingReviewService.toDto(review.get());
                score = review.get().getScore();
                maxScore = speakingReviewService.maxScore(task.getExamMechanic());
            }
        }
        List<String> speakingQuestions = task.getMechanic().isManualReview()
                ? task.getItems().stream().map(TaskItem::getPrompt).toList()
                : null;
        // Запись устного ответа и отметка её удаления очисткой; для остальных работ — null/false.
        WorkRecordingService.WorkRecordingView recording = workRecordingService.viewOf(work);

        return WorkReportDetailDto.builder()
                .workId(work.getId())
                .studentId(work.getStudent().getId())
                .studentName(displayName(work.getStudent()))
                .taskId(task.getId())
                .taskPublicId(task.getPublicId())
                .taskName(task.getName())
                .taskInstruction(task.getInstruction())
                .topics(topicNames(task.getTopics()))
                .taskTypes(taskTypeNames(task.getTaskTypes()))
                .isMixed(task.getIsMixed())
                .mechanic(task.getMechanic())
                .context(task.getContext())
                .startedAt(work.getStartedAt())
                .completedAt(work.getCompletedAt())
                .durationSeconds(durationSeconds(work))
                .errorsCount(errors)
                .score(score)
                .maxScore(maxScore)
                .items(items)
                .aiComment(null)
                .speakingReview(speakingReview)
                .speakingQuestions(speakingQuestions)
                .recording(recording.recording())
                .recordingPurged(recording.purged())
                .examMechanicName(task.getExamMechanic() == null ? null : task.getExamMechanic().getName())
                .build();
    }

    // ---------- helpers ----------

    /** Работа существует, не удалена и принадлежит именно этому ученику. */
    private StudentWork loadOwnedWork(Long studentId, Long workId) {
        StudentWork work = studentWorkRepository.findByIdAndDeletedAtIsNull(workId)
                .orElseThrow(() -> new ResourceNotFoundException("Назначение не найдено: id=" + workId));
        if (!work.getStudent().getId().equals(studentId)) {
            throw new AccessDeniedException("Назначение принадлежит другому ученику");
        }
        return work;
    }

    /** EXPIRED / CANCELLED — терминальные состояния: start / submit / complete запрещены. */
    private void assertNotTerminal(StudentWork work) {
        if (work.getStatus() == TaskAssignmentStatus.EXPIRED) {
            throw new ConflictException("Срок выполнения истёк, работа помечена EXPIRED");
        }
        if (work.getStatus() == TaskAssignmentStatus.CANCELLED) {
            throw new ConflictException("Назначение отменено учителем");
        }
    }

    /** Пункт должен принадлежать заданию этой работы. */
    private TaskItem findItem(StudentWork work, Long taskItemId) {
        return work.getTask().getItems().stream()
                .filter(i -> i.getId().equals(taskItemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Пункт не найден в этом задании: id=" + taskItemId));
    }

    /** Первая подходящая стратегия проверки (единственная реализация пока — ExactMatchChecker). */
    private AnswerChecker pickChecker(TaskItem item) {
        TaskMechanic mechanic = item.getTask().getMechanic();
        return checkers.stream()
                .filter(c -> c.supports(item))
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException(
                        "Нет стратегии проверки для формата " + mechanic));
    }

    /** Ленивое создание строки прогресса при первом submit; UNIQUE-конфликт гонки — перечитать. */
    private StudentWorkItemProgress findOrCreateProgress(StudentWork work, TaskItem item) {
        return progressRepository.findByWorkAndItem(work.getId(), item.getId())
                .orElseGet(() -> {
                    try {
                        StudentWorkItemProgress created = StudentWorkItemProgress.builder()
                                .studentWork(work)
                                .taskItem(item)
                                .status(ItemProgressStatus.NOT_STARTED)
                                .answerAttempts(0)
                                .hintsGiven(0)
                                .firstTryCorrect(false)
                                .build();
                        return progressRepository.saveAndFlush(created);
                    } catch (DataIntegrityViolationException race) {
                        return progressRepository.findByWorkAndItem(work.getId(), item.getId())
                                .orElseThrow(() -> new ConflictException(
                                        "Не удалось создать строку прогресса для пункта id=" + item.getId()));
                    }
                });
    }

    private void saveProgress(StudentWorkItemProgress progress) {
        progressRepository.save(progress);
    }

    private boolean isAllSolved(StudentWork work) {
        // «Все закрыты» — по «единицам прогресса» (для matching — пары, «лишние» мимо).
        List<TaskItem> items = sortedItems(work).stream()
                .filter(taskItemAnswers::countsTowardsProgress)
                .toList();
        Map<Long, StudentWorkItemProgress> byItemId = progressByItem(work.getId());
        return items.stream().allMatch(i -> {
            StudentWorkItemProgress p = byItemId.get(i.getId());
            return p != null && (p.getStatus() == ItemProgressStatus.SOLVED
                    || p.getStatus() == ItemProgressStatus.FAILED);
        });
    }

    private int clampHints(Integer hintsUsed) {
        if (hintsUsed == null || hintsUsed < 0) {
            return 0;
        }
        return Math.min(hintsUsed, MAX_HINTS);
    }

    private int nullToZero(Integer value) {
        return value == null ? 0 : value;
    }

    private StudentWorkCompleteResponse toCompleteResponse(StudentWork work) {
        int total = (int) work.getTask().getItems().stream()
                .filter(taskItemAnswers::countsTowardsProgress)
                .count();
        return StudentWorkCompleteResponse.builder()
                .workId(work.getId())
                .completedAt(work.getCompletedAt())
                .totalItems(total)
                .firstTryCorrect(nullToZero(work.getFirstTryCorrect()))
                .correctAfterHints(nullToZero(work.getCorrectAfterHints()))
                .totalHintsGiven(nullToZero(work.getTotalHintsGiven()))
                .build();
    }

    private List<TaskItem> sortedItems(StudentWork work) {
        // Пункты живого задания, упорядоченные по position (soft-delete есть у Task, а не у TaskItem).
        if (work.getTask().getDeletedAt() != null) {
            throw new InvalidRequestException("Задание удалено учителем, выполнение недоступно");
        }
        return work.getTask().getItems().stream()
                .sorted(Comparator.comparing(TaskItem::getPosition,
                        Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    private Map<Long, StudentWorkItemProgress> progressByItem(Long workId) {
        return progressRepository.findByWorkIdWithItem(workId).stream()
                .collect(Collectors.toMap(p -> p.getTaskItem().getId(), Function.identity()));
    }

    private StudentWorkDetailResponse buildDetail(StudentWork work) {
        List<TaskItem> items = sortedItems(work);
        Map<Long, StudentWorkItemProgress> byItemId = progressByItem(work.getId());
        var task = work.getTask();

        return StudentWorkDetailResponse.builder()
                .workId(work.getId())
                .taskId(task.getId())
                .taskPublicId(task.getPublicId())
                .taskName(task.getName())
                .instruction(task.getInstruction())
                .context(stripTranscript(task.getContext()))
                .status(work.getStatus())
                .deadline(work.getDeadline())
                .startedAt(work.getStartedAt())
                .completedAt(work.getCompletedAt())
                .items(items.stream().map(this::toItemDto).toList())
                .progress(items.stream().map(item -> toProgressDto(item, byItemId.get(item.getId()))).toList())
                .levels(task.getLevels() != null ? task.getLevels().stream().map(Enum::name).collect(Collectors.toSet()) : null)
                .taskTypes(task.getTaskTypes() != null ? task.getTaskTypes().stream()
                        .map(tt -> TaskTypeResponse.builder()
                                .id(tt.getId())
                                .name(tt.getName())
                                .description(tt.getDescription())
                                .isActive(tt.getIsActive())
                                .build())
                        .toList() : null)
                .topics(task.getTopics() != null ? task.getTopics().stream()
                        .map(t -> TopicResponse.builder()
                                .id(t.getId())
                                .name(t.getName())
                                .build())
                        .toList() : null)
                .mechanic(task.getMechanic())
                .isMixed(task.getIsMixed())
                .examMechanicName(task.getExamMechanic() == null ? null : task.getExamMechanic().getName())
                .source(task.getSource())
                .sourceUrl(task.getSourceUrl())
                .executionVariant(work.getExecutionVariant())
                .build();
    }

    private StudentTaskItemDto toItemDto(TaskItem item) {
        return StudentTaskItemDto.builder()
                .id(item.getId())
                .prompt(item.getPrompt())
                .data(stripCorrectAnswer(item.getData()))
                .hasAnswerKey(taskItemAnswers.countsTowardsProgress(item))
                .position(item.getPosition())
                .build();
    }

    /** Для пункта без начатой работы отдаём виртуальный NOT_STARTED с нулями. */
    /** Ошибки: позиции, где ФИНАЛЬНЫЙ ответ не совпал с эталоном. */
    private int countFinalErrors(List<StudentWorkItemProgress> progresses) {
        return (int) progresses.stream()
                .filter(p -> {
                    String correct = taskItemAnswers.expectedAnswer(p.getTaskItem());
                    String answer = p.getStudentAnswer();
                    // Пустой эталон («лишнее» утверждение matching): верно только отсутствие ответа.
                    if (correct == null || correct.isBlank()) {
                        return answer != null && !answer.isBlank();
                    }
                    return answer == null || !correct.trim().equalsIgnoreCase(answer.trim());
                })
                .count();
    }

    private WorkItemAnswerDto toItemAnswer(StudentWorkItemProgress progress, TaskItem item) {
        // progress == null — пункт без строки прогресса («лишнее» утверждение из старой сдачи).
        String correct = taskItemAnswers.expectedAnswer(item);
        String answer = progress == null ? null : progress.getStudentAnswer();
        boolean isCorrect = (correct == null || correct.isBlank())
                ? (answer == null || answer.isBlank())
                : answer != null && correct.trim().equalsIgnoreCase(answer.trim());
        TaskMechanic mechanic = item.getTask().getMechanic();
        // Для MATCHING отчёт показывает пары «цифра+буква» (например, "1B"), как в отчёте учителя.
        if (mechanic == TaskMechanic.MATCHING) {
            // «Лишнее» утверждение (эталона нет) ошибкой не считается — вне проверки;
            // сохранённая для него буква — это ввод ученика для отчёта, не вердикт.
            boolean matchingCorrect = correct == null || correct.isBlank()
                    || (answer != null && correct.trim().equalsIgnoreCase(answer.trim()));
            return WorkItemAnswerDto.builder()
                    .taskItemId(item.getId())
                    .position(item.getPosition())
                    .mechanic(mechanic.name())
                    .prompt(item.getPrompt())
                    .data(item.getData())
                    .correctAnswer(taskItemAnswers.formatMatchingPair(item.getPosition(), correct))
                    .studentAnswer(taskItemAnswers.formatMatchingPair(item.getPosition(), answer))
                    .correct(matchingCorrect)
                    .attemptsCount(progress == null ? 0 : progress.getAnswerAttempts())
                    .hintsGiven(progress == null ? 0 : progress.getHintsGiven())
                    .build();
        }
        return WorkItemAnswerDto.builder()
                .taskItemId(item.getId())
                .position(item.getPosition())
                .mechanic(mechanic != null ? mechanic.name() : null)
                .prompt(item.getPrompt())
                .data(item.getData())
                .correctAnswer(correct)
                .studentAnswer(answer)
                .correct(isCorrect)
                .attemptsCount(progress == null ? 0 : progress.getAnswerAttempts())
                .hintsGiven(progress == null ? 0 : progress.getHintsGiven())
                .build();
    }

    private Long durationSeconds(StudentWork work) {
        if (work.getStartedAt() == null || work.getCompletedAt() == null) {
            return null;
        }
        return java.time.Duration.between(work.getStartedAt(), work.getCompletedAt()).getSeconds();
    }

    private List<String> topicNames(Set<Topic> topics) {
        return topics.stream().map(Topic::getName).sorted().toList();
    }

    private List<String> taskTypeNames(Set<TaskType> types) {
        return types.stream().map(TaskType::getName).sorted().toList();
    }

    private String displayName(com.aitutor.backend.entities.User user) {
        String full = ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        return full.isEmpty() ? user.getUserName() : full;
    }

    private StudentItemProgressDto toProgressDto(TaskItem item, StudentWorkItemProgress progress) {
        if (progress == null) {
            return StudentItemProgressDto.builder()
                    .taskItemId(item.getId())
                    .status(ItemProgressStatus.NOT_STARTED)
                    .answerAttempts(0)
                    .hintsGiven(0)
                    .hintsRemaining(MAX_HINTS)
                    .lastAnswer(null)
                    .build();
        }
        return StudentItemProgressDto.builder()
                .taskItemId(item.getId())
                .status(progress.getStatus())
                .answerAttempts(progress.getAnswerAttempts())
                .hintsGiven(progress.getHintsGiven())
                .hintsRemaining(Math.max(0, MAX_HINTS - nullToZero(progress.getHintsGiven())))
                .lastAnswer(progress.getStudentAnswer())
                .build();
    }
}

