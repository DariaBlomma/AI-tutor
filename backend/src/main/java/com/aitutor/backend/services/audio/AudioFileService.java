package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.dto.audio.AudioFileUploadResponse;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.exceptions.StorageUnavailableException;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.helpers.AudioMimeDetector;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptWordRepository;
import com.aitutor.backend.security.CustomUserDetails;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpRange;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Аудиофайлы на сервере: материал заданий (альтернатива ссылкам Google Диска в tasks.context)
 * и записи устных ответов учеников. Файл хранится на диске как {audio.storage-path}/{publicId}.{ext};
 * для заданий в tasks.context.audioUrl пишется канонический URL /audio/files/{publicId}, записи
 * привязаны к работе напрямую (entity_type = 'student_work'). На диск всё пишется и читается стримом:
 * у контейнера -Xmx350m, файл целиком в память не грузится.
 */
@Service
@Slf4j
public class AudioFileService {

    /** audio_files.entity_type для записи устного ответа ученика (entity_id = id работы). */
    public static final String STUDENT_WORK_ENTITY_TYPE = "student_work";

    /** audio_files.entity_type для записи слова в «Произношении» (entity_id = id строки ответа попытки). */
    public static final String VOCABULARY_ATTEMPT_ENTITY_TYPE = "vocabulary_attempt";

    static final long MAX_SIZE_BYTES = 25L * 1024 * 1024;
    static final String TOO_LARGE_MESSAGE = "Файл больше 25 МБ — уменьшите размер или сожмите аудио.";
    static final String UNSUPPORTED_FORMAT_MESSAGE = "Поддерживаются только аудиоформаты MP3, M4A, OGG и WebM.";
    static final String FILE_UNAVAILABLE_MESSAGE = "Загруженный аудиофайл недоступен. Загрузите его заново.";

    /** MIME (по magic bytes) -> расширение файла на диске; форматы вне карты не принимаются. */
    private static final Map<String, String> EXTENSION_BY_MIME = Map.of(
            "audio/mpeg", "mp3",
            "audio/mp4", "m4a",
            "audio/ogg", "ogg",
            "audio/webm", "webm");
    /** Сколько байтов читать для определения формата: ftyp-бокс m4a лежит в байтах 4–8. */
    private static final int SNIFF_LENGTH = 16;
    private static final int MAX_FILENAME_LENGTH = 255; // audio_files.original_filename VARCHAR(255)
    private static final int COPY_BUFFER_SIZE = 8192;
    private static final String TEACHER_AUTHORITY = "ROLE_TEACHER";

    private final Path storagePath;
    private final AudioFileRepository audioFileRepository;
    private final TaskRepository taskRepository;
    private final StudentWorkRepository studentWorkRepository;
    private final VocabularyAttemptWordRepository vocabularyAttemptWordRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final List<AudioReferenceChecker> referenceCheckers;

    public AudioFileService(AppConfig appConfig,
                            AudioFileRepository audioFileRepository,
                            TaskRepository taskRepository,
                            StudentWorkRepository studentWorkRepository,
                            VocabularyAttemptWordRepository vocabularyAttemptWordRepository,
                            UserRepository userRepository,
                            ObjectMapper objectMapper,
                            List<AudioReferenceChecker> referenceCheckers) {
        this.storagePath = Path.of(appConfig.getAudio().getStoragePath()).toAbsolutePath().normalize();
        this.audioFileRepository = audioFileRepository;
        this.taskRepository = taskRepository;
        this.studentWorkRepository = studentWorkRepository;
        this.vocabularyAttemptWordRepository = vocabularyAttemptWordRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.referenceCheckers = referenceCheckers;
    }

    /** Каталог создаём заранее и проверяем запись: иначе первый upload упадёт с AccessDeniedException. */
    @PostConstruct
    void initStorage() {
        try {
            Files.createDirectories(storagePath);
            if (!Files.isWritable(storagePath)) {
                throw new IOException("каталог недоступен для записи");
            }
            Path probe = Files.createTempFile(storagePath, ".write-check-", ".tmp");
            Files.deleteIfExists(probe);
        } catch (IOException | SecurityException e) {
            log.error("Аудио-хранилище недоступно: {}", storagePath, e);
            throw new IllegalStateException(
                    "Аудио-хранилище недоступно: " + storagePath + ". Проверьте, что каталог существует и доступен "
                            + "на запись (app.audio.storage-path / AUDIO_STORAGE_PATH, для Docker — bind-mount AUDIO_HOST_DIR).", e);
        }
        log.info("Каталог аудиофайлов: {}", storagePath);
    }

    /**
     * Загрузка файла на сервер. Формат определяется по magic bytes — не по Content-Type запроса
     * и не по имени файла; имя на диске строится только из UUID и расширения этого формата.
     * Роль не проверяется: это забота web-слоя (SecurityConfig), сервис принимает любого
     * аутентифицированного пользователя.
     */
    @Transactional
    public AudioFileUploadResponse upload(MultipartFile file, CustomUserDetails uploader) {
        return toResponse(store(file, uploader.getId(), null, null, null));
    }

    /**
     * Запись устного ответа ученика: тот же приём файла, что и у загрузки учителя, но файл сразу
     * привязан к работе (entity_type = 'student_work'). Вызывается в транзакции сдачи: откат сдачи
     * убирает и файл, и строку. Права на работу проверяет вызывающий сервис.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public AudioFile storeStudentRecording(MultipartFile file, Long workId, Integer durationSeconds, Long studentId) {
        return store(file, studentId, STUDENT_WORK_ENTITY_TYPE, workId, durationSeconds);
    }

    /**
     * Запись слова в «Произношении» словаря: файл сразу привязан к строке ответа попытки
     * (entity_type = 'vocabulary_attempt', entity_id = id ответа). Вызывается в транзакции
     * сохранения ответа: откат убирает и файл, и строку. Права на попытку проверяет вызывающий сервис.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public AudioFile storeVocabularyAttemptRecording(MultipartFile file, Long attemptWordId, Integer durationSeconds,
                                                     Long studentId) {
        return store(file, studentId, VOCABULARY_ATTEMPT_ENTITY_TYPE, attemptWordId, durationSeconds);
    }

    private AudioFile store(MultipartFile file, Long uploaderId, String entityType, Long entityId,
                            Integer durationSeconds) {
        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("Файл не выбран");
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw new InvalidRequestException(TOO_LARGE_MESSAGE);
        }
        String mimeType = AudioMimeDetector.detectStrict(sniff(file));
        String extension = mimeType == null ? null : EXTENSION_BY_MIME.get(mimeType);
        if (extension == null) {
            throw new InvalidRequestException(UNSUPPORTED_FORMAT_MESSAGE);
        }

        UUID publicId = UUID.randomUUID();
        Path target = storagePath.resolve(publicId + "." + extension);
        writeFile(file, target);

        AudioFile audioFile = AudioFile.builder()
                .publicId(publicId)
                .originalFilename(originalFilename(file, extension))
                .mimeType(mimeType)
                .sizeBytes(file.getSize())
                .storageFilename(target.getFileName().toString())
                .entityType(entityType)
                .entityId(entityId)
                .durationSeconds(durationSeconds)
                .createdBy(userRepository.getReferenceById(uploaderId))
                .build();
        try {
            AudioFile saved = audioFileRepository.saveAndFlush(audioFile);
            // Файл на диске живёт только вместе со строкой в БД, откат транзакции (в т.ч. на commit) убирает и его.
            registerRollbackCleanup(target);
            log.info("Аудиофайл сохранён: publicId={}, size={}, mime={}, userId={}, owner={}",
                    publicId, file.getSize(), mimeType, uploaderId, describeOwner(entityType, entityId));
            return saved;
        } catch (RuntimeException e) {
            // INSERT не прошёл — файл без строки в БД стал бы orphan'ом, который cleanup не найдёт.
            deleteFromDiskQuietly(target);
            throw e;
        }
    }

    /**
     * Удаление записи ученика ежемесячной очисткой — без проверки ссылок: решение принято самим
     * критерием очистки (работа проверена раньше срока хранения). Критерий перепроверяется здесь,
     * чтобы не удалить запись работы, проверенной уже после выборки кандидатов. Строка расшифровки
     * уходит каскадом (ON DELETE CASCADE), проверка учителя не затрагивается.
     */
    @Transactional
    public boolean purgeStudentRecording(AudioFile recording, Instant cutoff) {
        if (!STUDENT_WORK_ENTITY_TYPE.equals(recording.getEntityType()) || recording.getEntityId() == null) {
            return false;
        }
        StudentWork work = studentWorkRepository.findById(recording.getEntityId()).orElse(null);
        if (work == null || work.getStatus() != TaskAssignmentStatus.COMPLETED || work.getCompletedAt() == null
                || work.getCompletedAt().isAfter(cutoff) || work.getRecordingPurgedAt() != null) {
            return false;
        }
        Path path = resolvePath(recording);
        audioFileRepository.delete(recording);
        audioFileRepository.flush();
        work.setRecordingPurgedAt(Instant.now());
        studentWorkRepository.save(work);
        deleteFileAfterCommit(path);
        log.info("Запись ответа ученика удалена очисткой: publicId={}, workId={}",
                recording.getPublicId(), work.getId());
        return true;
    }

    /**
     * Выдача файла плееру: inline, с поддержкой Range (перемотка), без кэширования.
     * Тело пишется стримом из файла. Права: учитель/админ — любой файл, ученик — только аудио
     * задания, назначенного ему, и записи своих работ (иначе 404 — не раскрываем существование
     * чужих файлов).
     */
    public void stream(UUID publicId, CustomUserDetails listener, String rangeHeader, HttpServletResponse response)
            throws IOException {
        AudioFile audioFile = findExisting(publicId);
        assertCanListen(audioFile, listener);
        Path path = existingPath(audioFile);

        long total = fileSize(path);
        HttpRange range = parseRange(rangeHeader);
        boolean partial = range != null;
        long start = partial ? range.getRangeStart(total) : 0;
        long end = partial ? Math.min(range.getRangeEnd(total), total - 1) : total - 1;
        if (partial && start >= total) {
            response.setStatus(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE.value());
            response.setHeader(HttpHeaders.CONTENT_RANGE, "bytes */" + total);
            return;
        }

        // Поток открываем до выставления заголовков: ошибка диска должна уйти как 503 с JSON-телом.
        InputStream in;
        try {
            in = Files.newInputStream(path);
            in.skipNBytes(start);
        } catch (IOException e) {
            log.error("Не удалось открыть аудиофайл для чтения: {}", path, e);
            throw new StorageUnavailableException("Хранилище аудио недоступно. Попробуйте позже.", e);
        }
        try (InputStream audio = in) {
            response.setStatus(partial ? HttpStatus.PARTIAL_CONTENT.value() : HttpStatus.OK.value());
            response.setHeader(HttpHeaders.CONTENT_TYPE, audioFile.getMimeType());
            // Перемотка в <audio> работает только при явном Accept-Ranges на первом (200) ответе тоже.
            response.setHeader(HttpHeaders.ACCEPT_RANGES, "bytes");
            // Токен доступа уходит в query (?token=): ответ не должен оставаться в кэше браузера и прокси.
            response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-store");
            response.setHeader(HttpHeaders.CONTENT_DISPOSITION, "inline");
            if (partial) {
                response.setHeader(HttpHeaders.CONTENT_RANGE, "bytes " + start + "-" + end + "/" + total);
            }
            response.setContentLengthLong(end - start + 1);
            // Клиент может оборвать соединение (ClientAbortException) — это штатно, обработчик уже есть.
            copyExactly(audio, response.getOutputStream(), end - start + 1);
        }
    }

    /** Метаданные файла (имя, размер, MIME) — для формы редактирования задания. */
    @Transactional(readOnly = true)
    public AudioFileUploadResponse getMeta(UUID publicId) {
        return toResponse(findExisting(publicId));
    }

    /**
     * Удаляет файл, если на него нет живых ссылок; иначе ничего не делает. Строка блокируется
     * до commit: параллельное сохранение задания с этим файлом (assertAvailable) либо успеет
     * первым — тогда файл останется, либо получит 400 «файл недоступен».
     */
    @Transactional
    public boolean deleteIfUnreferenced(UUID publicId) {
        AudioFile audioFile = audioFileRepository.findByPublicIdForUpdate(publicId).orElse(null);
        if (audioFile == null || isReferenced(audioFile)) {
            return false;
        }
        Path path = resolvePath(audioFile);
        if (!Files.exists(path)) {
            log.warn("Аудиофайл есть в БД, но нет на диске: publicId={}, path={}", publicId, path);
        }
        audioFileRepository.delete(audioFile);
        audioFileRepository.flush();
        deleteFileAfterCommit(path);
        log.info("Аудиофайл удалён: publicId={}", publicId);
        return true;
    }

    /**
     * Проверка перед сохранением задания с загруженным файлом: строка в БД и файл на диске существуют,
     * иначе 400 (файл мог удалить cleanup, пока форма была открыта). Строка блокируется до commit
     * сохранения — cleanup не удалит файл «из-под» сохраняемого задания.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void assertAvailable(String contextJson) {
        UUID publicId = extractUploadedPublicId(contextJson);
        if (publicId == null) {
            return;
        }
        AudioFile audioFile = audioFileRepository.findByPublicIdForUpdate(publicId).orElse(null);
        if (audioFile == null || !Files.isRegularFile(resolvePath(audioFile))) {
            log.warn("Сохранение задания с недоступным аудиофайлом: publicId={}", publicId);
            throw new InvalidRequestException(FILE_UNAVAILABLE_MESSAGE);
        }
    }

    /**
     * publicId загруженного файла из tasks.context (audioUrl = /audio/files/{publicId}) либо null —
     * внешняя ссылка или аудио нет. Серверный URL в старом ключе url или с битым id не допускается:
     * поиск ссылок идёт строго по audioUrl, такой файл посчитали бы неиспользуемым и удалили.
     */
    public UUID extractUploadedPublicId(String contextJson) {
        if (contextJson == null || contextJson.isBlank() || !contextJson.contains(AudioFileUrls.URL_PREFIX)) {
            return null;
        }
        JsonNode context;
        try {
            context = objectMapper.readTree(contextJson);
        } catch (JacksonException e) {
            throw new InvalidRequestException("tasks.context: некорректный JSON");
        }
        String audioUrl = textOrNull(context, "audioUrl");
        UUID publicId = AudioFileUrls.extractPublicId(audioUrl);
        if (publicId == null && (AudioFileUrls.isServerAudioUrl(audioUrl)
                || AudioFileUrls.isServerAudioUrl(textOrNull(context, "url")))) {
            throw new InvalidRequestException(
                    "Для загруженного файла укажите tasks.context.audioUrl = " + AudioFileUrls.URL_PREFIX + "{publicId}");
        }
        return publicId;
    }

    // ---------- права и поиск ----------

    /**
     * Учитель/админ слушает любой файл; ученик — аудио задания, назначенного ему, и записи своих
     * работ. Чужой файл не раскрываем: вместо 403 — 404.
     */
    private void assertCanListen(AudioFile audioFile, CustomUserDetails listener) {
        if (listener == null) {
            throw new AccessDeniedException("Требуется аутентификация");
        }
        boolean teacher = listener.getAuthorities().stream()
                .anyMatch(authority -> TEACHER_AUTHORITY.equals(authority.getAuthority()));
        if (teacher) {
            return;
        }
        if (STUDENT_WORK_ENTITY_TYPE.equals(audioFile.getEntityType())) {
            if (audioFile.getEntityId() != null && studentWorkRepository.existsByIdAndStudentIdAndDeletedAtIsNull(
                    audioFile.getEntityId(), listener.getId())) {
                return;
            }
            throw new ResourceNotFoundException("Аудиофайл не найден");
        }
        if (VOCABULARY_ATTEMPT_ENTITY_TYPE.equals(audioFile.getEntityType())) {
            if (vocabularyAttemptWordRepository.findStudentIdByAudioFileId(audioFile.getId())
                    .filter(studentId -> studentId.equals(listener.getId())).isPresent()) {
                return;
            }
            throw new ResourceNotFoundException("Аудиофайл не найден");
        }
        if (!taskRepository.existsStudentWorkByAudioUrl(AudioFileUrls.url(audioFile.getPublicId()), listener.getId())) {
            throw new ResourceNotFoundException("Аудиофайл не найден");
        }
    }

    private boolean isReferenced(AudioFile audioFile) {
        return referenceCheckers.stream().anyMatch(checker -> checker.isReferenced(audioFile));
    }

    private AudioFile findExisting(UUID publicId) {
        return audioFileRepository.findByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Аудиофайл не найден"));
    }

    // ---------- файлы на диске ----------

    /** Полный путь из имени в БД; имя всегда внутри каталога хранения (защита от '..', если данные повреждены). */
    private Path resolvePath(AudioFile audioFile) {
        Path path = storagePath.resolve(audioFile.getStorageFilename()).normalize();
        if (!storagePath.equals(path.getParent())) {
            log.error("Некорректное имя аудиофайла в БД: {}", audioFile.getStorageFilename());
            throw new StorageUnavailableException("Некорректное имя файла аудио");
        }
        return path;
    }

    /** Путь существующего файла (в т.ч. для отправки записи провайдеру); «строка в БД есть, файла нет» — 404 с WARN. */
    public Path existingPath(AudioFile audioFile) {
        Path path = resolvePath(audioFile);
        if (!Files.isRegularFile(path)) {
            log.warn("Аудиофайл есть в БД, но нет на диске: publicId={}, path={}", audioFile.getPublicId(), path);
            throw new ResourceNotFoundException("Аудиофайл не найден");
        }
        return path;
    }

    private static long fileSize(Path path) {
        try {
            return Files.size(path);
        } catch (IOException e) {
            log.error("Не удалось прочитать размер аудиофайла: {}", path, e);
            throw new StorageUnavailableException("Хранилище аудио недоступно. Попробуйте позже.", e);
        }
    }

    private byte[] sniff(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            return in.readNBytes(SNIFF_LENGTH);
        } catch (IOException e) {
            log.error("Не удалось прочитать загруженный файл", e);
            throw new StorageUnavailableException("Не удалось прочитать загруженный файл. Попробуйте позже.", e);
        }
    }

    private void writeFile(MultipartFile file, Path target) {
        try (InputStream in = file.getInputStream()) {
            // Стрим на диск: у контейнера -Xmx350m, файл целиком в память не читается.
            Files.copy(in, target);
            if (Files.size(target) != file.getSize()) {
                throw new IOException("записано " + Files.size(target) + " байт из " + file.getSize());
            }
        } catch (IOException e) {
            log.error("Не удалось записать аудиофайл на диск: {}", target, e);
            deleteFromDiskQuietly(target);
            throw new StorageUnavailableException("Хранилище аудио недоступно. Попробуйте позже.", e);
        }
    }

    private static void deleteFromDiskQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException e) {
            log.error("Не удалось удалить аудиофайл с диска: {}", path, e);
        }
    }

    /** Файл на диске живёт только вместе со строкой в БД: откат транзакции убирает и его. */
    private static void registerRollbackCleanup(Path target) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED) {
                        deleteFromDiskQuietly(target);
                    }
                }
            });
        }
    }

    /** С диска файл убираем после commit: при откате владелец остаётся с целым файлом. */
    private static void deleteFileAfterCommit(Path path) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteFromDiskQuietly(path);
                }
            });
        } else {
            deleteFromDiskQuietly(path);
        }
    }

    private static String describeOwner(String entityType, Long entityId) {
        return entityType == null ? "задание (tasks.context)" : entityType + "#" + entityId;
    }

    /** Первый диапазон из Range (плееры шлют один); битый заголовок -> null (отдаём файл целиком). */
    private static HttpRange parseRange(String rangeHeader) {
        if (rangeHeader == null || rangeHeader.isBlank()) {
            return null;
        }
        try {
            List<HttpRange> ranges = HttpRange.parseRanges(rangeHeader);
            return ranges.isEmpty() ? null : ranges.get(0);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static void copyExactly(InputStream in, OutputStream out, long length) throws IOException {
        byte[] buffer = new byte[COPY_BUFFER_SIZE];
        long remaining = length;
        while (remaining > 0) {
            int read = in.read(buffer, 0, (int) Math.min(buffer.length, remaining));
            if (read < 0) {
                return; // файл урезали во время отдачи — недостающие байты нечем взять
            }
            out.write(buffer, 0, read);
            remaining -= read;
        }
    }

    private static String textOrNull(JsonNode node, String key) {
        JsonNode value = node.get(key);
        return value != null && value.isTextual() ? value.asText() : null;
    }

    private static String originalFilename(MultipartFile file, String extension) {
        String name = file.getOriginalFilename();
        if (name == null || name.isBlank()) {
            return "audio." + extension;
        }
        // Некоторые браузеры присылают путь целиком — оставляем только имя.
        int separator = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        String filename = name.substring(separator + 1).trim();
        return filename.length() > MAX_FILENAME_LENGTH ? filename.substring(0, MAX_FILENAME_LENGTH) : filename;
    }

    private static AudioFileUploadResponse toResponse(AudioFile audioFile) {
        return AudioFileUploadResponse.builder()
                .publicId(audioFile.getPublicId().toString())
                .url(AudioFileUrls.url(audioFile.getPublicId()))
                .originalFilename(audioFile.getOriginalFilename())
                .mimeType(audioFile.getMimeType())
                .sizeBytes(audioFile.getSizeBytes())
                .build();
    }
}
