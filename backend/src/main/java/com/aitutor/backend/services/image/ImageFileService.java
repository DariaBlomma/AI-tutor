package com.aitutor.backend.services.image;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.dto.image.ImageFileUploadResponse;
import com.aitutor.backend.entities.ImageFile;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.exceptions.StorageUnavailableException;
import com.aitutor.backend.helpers.ImageFileUrls;
import com.aitutor.backend.helpers.ImageMimeDetector;
import com.aitutor.backend.helpers.SvgSanitizer;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.image.ImageFileRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.security.CustomUserDetails;
import com.aitutor.backend.security.SecurityUtils;
import jakarta.annotation.PostConstruct;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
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
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Картинки, загруженные на сервер (материал устного монолога ЕГЭ — по аналогии с AudioFileService).
 * Файл хранится на диске как {app.image.storage-path}/{publicId}.{ext}; в tasks.context.imageUrls
 * пишутся канонические URL /image/files/{publicId} (их может быть несколько — у монолога ЕГЭ две).
 * Права: учитель/админ — любой файл, ученик — картинки задания, назначенного ему, и картинки
 * уроков из курсов, к которым он привязан.
 */
@Service
@Slf4j
public class ImageFileService {

    static final long MAX_SIZE_BYTES = 10L * 1024 * 1024;
    static final String TOO_LARGE_MESSAGE = "Файл больше 10 МБ — уменьшите размер картинки.";
    static final String UNSUPPORTED_FORMAT_MESSAGE = "Поддерживаются только форматы JPEG, PNG и WebP.";
    static final String SVG_TEACHER_MESSAGE = "Загружать SVG может только администратор.";
    static final String SVG_UNSAFE_MESSAGE = "SVG не прошёл проверку безопасности и не может быть загружен.";
    static final String FILE_UNAVAILABLE_MESSAGE = "Загруженная картинка недоступна. Загрузите её заново.";

    /** MIME (по magic bytes) -> расширение файла на диске; форматы вне карты не принимаются. */
    private static final Map<String, String> EXTENSION_BY_MIME = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/webp", "webp",
            ImageMimeDetector.SVG_MIME, "svg");
    /** Сколько байтов читать для определения формата: WebP-подпись лежит в байтах 8–12,
     * а для SVG нужно найти открывающий тег — он может идти после XML-декларации и комментариев. */
    private static final int SNIFF_LENGTH = 1024;
    private static final int MAX_FILENAME_LENGTH = 255; // image_files.original_filename VARCHAR(255)
    private static final int COPY_BUFFER_SIZE = 8192;
    private static final String TEACHER_AUTHORITY = "ROLE_TEACHER";

    private final Path storagePath;
    private final ImageFileRepository imageFileRepository;
    private final TaskRepository taskRepository;
    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;
    private final ObjectMapper objectMapper;
    private final List<ImageReferenceChecker> referenceCheckers;

    public ImageFileService(AppConfig appConfig,
                            ImageFileRepository imageFileRepository,
                            TaskRepository taskRepository,
                            UserRepository userRepository,
                            LessonRepository lessonRepository,
                            ObjectMapper objectMapper,
                            List<ImageReferenceChecker> referenceCheckers) {
        this.storagePath = Path.of(appConfig.getImage().getStoragePath()).toAbsolutePath().normalize();
        this.imageFileRepository = imageFileRepository;
        this.taskRepository = taskRepository;
        this.userRepository = userRepository;
        this.lessonRepository = lessonRepository;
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
            log.error("Хранилище картинок недоступно: {}", storagePath, e);
            throw new IllegalStateException(
                    "Хранилище картинок недоступно: " + storagePath + ". Проверьте, что каталог существует и доступен "
                            + "на запись (app.image.storage-path / IMAGE_STORAGE_PATH, для Docker — bind-mount IMAGE_HOST_DIR).", e);
        }
        log.info("Каталог картинок: {}", storagePath);
    }

    /**
     * Загрузка файла на сервер. Формат определяется по magic bytes — не по Content-Type запроса
     * и не по имени файла; имя на диске строится только из UUID и расширения этого формата.
     * Роль не проверяется: это забота web-слоя (SecurityConfig), сервис принимает любого
     * аутентифицированного пользователя. Единственное исключение — SVG: его может загрузить
     * только админ, и только после проверки SvgSanitizer (вектор умеет исполнять скрипты).
     */
    @Transactional
    public ImageFileUploadResponse upload(MultipartFile file, CustomUserDetails uploader) {
        if (file == null || file.isEmpty()) {
            throw new InvalidRequestException("Файл не выбран");
        }
        if (file.getSize() > MAX_SIZE_BYTES) {
            throw new InvalidRequestException(TOO_LARGE_MESSAGE);
        }
        byte[] sniffed = sniff(file);
        String mimeType = ImageMimeDetector.detectStrict(sniffed);
        String extension = mimeType == null ? null : EXTENSION_BY_MIME.get(mimeType);
        if (extension == null) {
            throw new InvalidRequestException(UNSUPPORTED_FORMAT_MESSAGE);
        }
        if (ImageMimeDetector.SVG_MIME.equals(mimeType)) {
            assertSvgAllowed(file);
        }

        UUID publicId = UUID.randomUUID();
        Path target = storagePath.resolve(publicId + "." + extension);
        writeFile(file, target);

        ImageFile imageFile = ImageFile.builder()
                .publicId(publicId)
                .originalFilename(originalFilename(file, extension))
                .mimeType(mimeType)
                .sizeBytes(file.getSize())
                .storageFilename(target.getFileName().toString())
                .createdBy(userRepository.getReferenceById(uploader.getId()))
                .build();
        try {
            ImageFileUploadResponse response = toResponse(imageFileRepository.saveAndFlush(imageFile));
            // Файл на диске живёт только вместе со строкой в БД, откат транзакции (в т.ч. на commit) убирает и его.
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
            log.info("Картинка загружена: publicId={}, size={}, mime={}, userId={}",
                    publicId, file.getSize(), mimeType, uploader.getId());
            return response;
        } catch (RuntimeException e) {
            // INSERT не прошёл — файл без строки в БД стал бы orphan'ом, который cleanup не найдёт.
            deleteFromDiskQuietly(target);
            throw e;
        }
    }

    /**
     * Выдача картинки в &lt;img&gt;: inline, целиком (Range картинкам не нужен). Тело пишется
     * стримом из файла. Права: учитель/админ — любой файл, ученик — только картинку задания,
     * назначенного ему (иначе 404 — не раскрываем существование чужих файлов).
     */
    public void stream(UUID publicId, CustomUserDetails viewer, HttpServletResponse response) throws IOException {
        ImageFile imageFile = findExisting(publicId);
        assertCanView(imageFile, viewer);
        Path path = existingPath(imageFile);

        long total = fileSize(path);
        InputStream in;
        try {
            in = Files.newInputStream(path);
        } catch (IOException e) {
            log.error("Не удалось открыть картинку для чтения: {}", path, e);
            throw new StorageUnavailableException("Хранилище картинок недоступно. Попробуйте позже.", e);
        }
        try (InputStream image = in) {
            response.setStatus(org.springframework.http.HttpStatus.OK.value());
            response.setHeader(HttpHeaders.CONTENT_TYPE, imageFile.getMimeType());
            // Токен доступа уходит в query (?token=): ответ не должен оставаться в кэше браузера и прокси.
            response.setHeader(HttpHeaders.CACHE_CONTROL, "private, no-store");
            // SVG — исполняемый формат (скрипты внутри разметки): открывается в <img> безопасно,
            // но прямой переход по URL выполняет документ. Песочница CSP запрещает скрипты,
            // загрузку внешних ресурсов и формы; инлайновые стили оставлены — заливки и
            // градиенты часто заданы через style.
            if (ImageMimeDetector.SVG_MIME.equals(imageFile.getMimeType())) {
                // В этой версии HttpHeaders константы CSP нет — заголовок литералом.
                response.setHeader("Content-Security-Policy",
                        "default-src 'none'; style-src 'unsafe-inline'; sandbox");
            }
            response.setHeader(HttpHeaders.CONTENT_DISPOSITION, "inline");
            response.setContentLengthLong(total);
            copyExactly(image, response.getOutputStream(), total);
        }
    }

    /** Метаданные файла (имя, размер, MIME) — для формы редактирования задания. */
    @Transactional(readOnly = true)
    public ImageFileUploadResponse getMeta(UUID publicId) {
        return toResponse(findExisting(publicId));
    }

    /**
     * Удаляет файл, если на него нет живых ссылок; иначе ничего не делает. Строка блокируется
     * до commit: параллельное сохранение задания с этим файлом (assertAvailable) либо успеет
     * первым — тогда файл останется, либо получит 400 «файл недоступен».
     */
    @Transactional
    public boolean deleteIfUnreferenced(UUID publicId) {
        ImageFile imageFile = imageFileRepository.findByPublicIdForUpdate(publicId).orElse(null);
        if (imageFile == null || isReferenced(imageFile)) {
            return false;
        }
        Path path = resolvePath(imageFile);
        if (!Files.exists(path)) {
            log.warn("Картинка есть в БД, но нет на диске: publicId={}, path={}", publicId, path);
        }
        imageFileRepository.delete(imageFile);
        imageFileRepository.flush();
        // С диска файл убираем после commit: при откате задание-владелец остаётся с целым файлом.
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
        log.info("Картинка удалена: publicId={}", publicId);
        return true;
    }

    /**
     * Проверка перед сохранением задания с загруженными файлами: строки в БД и файлы на диске
     * существуют, иначе 400 (файл мог удалить cleanup, пока форма была открыта). Строки
     * блокируются до commit сохранения — cleanup не удалит файл «из-под» сохраняемого задания.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public void assertAvailable(List<UUID> publicIds) {
        for (UUID publicId : publicIds) {
            ImageFile imageFile = imageFileRepository.findByPublicIdForUpdate(publicId).orElse(null);
            if (imageFile == null || !Files.isRegularFile(resolvePath(imageFile))) {
                log.warn("Сохранение задания с недоступной картинкой: publicId={}", publicId);
                throw new InvalidRequestException(FILE_UNAVAILABLE_MESSAGE);
            }
        }
    }

    /**
     * publicId загруженных картинок из tasks.context (imageUrls = ["/image/files/{publicId}", ...]).
     * Серверный URL с битым id не допускается: поиск ссылок идёт строго по этому формату,
     * такой файл посчитали бы неиспользуемым и удалили.
     */
    public List<UUID> extractUploadedPublicIds(String contextJson) {
        List<UUID> publicIds = new ArrayList<>();
        if (contextJson == null || contextJson.isBlank() || !contextJson.contains(ImageFileUrls.URL_PREFIX)) {
            return publicIds;
        }
        JsonNode context;
        try {
            context = objectMapper.readTree(contextJson);
        } catch (JacksonException e) {
            throw new InvalidRequestException("tasks.context: некорректный JSON");
        }
        JsonNode urls = context.get("imageUrls");
        if (urls == null) {
            return publicIds;
        }
        if (!urls.isArray()) {
            throw new InvalidRequestException(
                    "tasks.context.imageUrls должен быть массивом " + ImageFileUrls.URL_PREFIX + "{publicId}");
        }
        Set<UUID> seen = new LinkedHashSet<>();
        for (JsonNode urlNode : urls) {
            if (!urlNode.isTextual()) {
                throw new InvalidRequestException(
                        "tasks.context.imageUrls должен быть массивом " + ImageFileUrls.URL_PREFIX + "{publicId}");
            }
            String url = urlNode.asText();
            UUID publicId = ImageFileUrls.extractPublicId(url);
            if (publicId == null && ImageFileUrls.isServerImageUrl(url)) {
                throw new InvalidRequestException(
                        "Для загруженной картинки укажите tasks.context.imageUrls = [\"" + ImageFileUrls.URL_PREFIX
                                + "{publicId}\", ...]");
            }
            if (publicId != null) {
                seen.add(publicId);
            }
        }
        publicIds.addAll(seen);
        return publicIds;
    }

    // ---------- права и поиск ----------

    /**
     * SVG: грузить может только админ (учителю — отдельная понятная ошибка), и файл целиком
     * проходит SvgSanitizer — текстовый формат определяется по началу, а допускается только
     * безопасная разметка без исполняемых элементов и внешних ссылок.
     */
    private static void assertSvgAllowed(MultipartFile file) {
        if (!SecurityUtils.isAdmin()) {
            throw new InvalidRequestException(SVG_TEACHER_MESSAGE);
        }
        byte[] allBytes;
        try (InputStream in = file.getInputStream()) {
            allBytes = in.readAllBytes();
        } catch (IOException e) {
            log.error("Не удалось прочитать загруженный файл", e);
            throw new StorageUnavailableException("Не удалось прочитать загруженный файл. Попробуйте позже.", e);
        }
        SvgSanitizer.validate(allBytes);
    }

    /** Учитель/админ смотрит любую картинку; ученик — только картинку задания, назначенного ему. */
    private void assertCanView(ImageFile imageFile, CustomUserDetails viewer) {
        if (viewer == null) {
            throw new AccessDeniedException("Требуется аутентификация");
        }
        boolean teacher = viewer.getAuthorities().stream()
                .anyMatch(authority -> TEACHER_AUTHORITY.equals(authority.getAuthority()));
        if (teacher) {
            return;
        }
        String url = ImageFileUrls.url(imageFile.getPublicId());
        if (taskRepository.existsStudentWorkByImageUrl(url, viewer.getId())
                || lessonRepository.existsAccessibleByImageUrl(url, viewer.getId())) {
            return;
        }
        throw new ResourceNotFoundException("Картинка не найдена");
    }

    private boolean isReferenced(ImageFile imageFile) {
        return referenceCheckers.stream().anyMatch(checker -> checker.isReferenced(imageFile));
    }

    private ImageFile findExisting(UUID publicId) {
        return imageFileRepository.findByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Картинка не найдена"));
    }

    // ---------- файлы на диске ----------

    /** Полный путь из имени в БД; имя всегда внутри каталога хранения (защита от '..', если данные повреждены). */
    private Path resolvePath(ImageFile imageFile) {
        Path path = storagePath.resolve(imageFile.getStorageFilename()).normalize();
        if (!storagePath.equals(path.getParent())) {
            log.error("Некорректное имя картинки в БД: {}", imageFile.getStorageFilename());
            throw new StorageUnavailableException("Некорректное имя файла картинки");
        }
        return path;
    }

    /** Путь существующего файла; «строка в БД есть, файла нет» — 404 с WARN. */
    private Path existingPath(ImageFile imageFile) {
        Path path = resolvePath(imageFile);
        if (!Files.isRegularFile(path)) {
            log.warn("Картинка есть в БД, но нет на диске: publicId={}, path={}", imageFile.getPublicId(), path);
            throw new ResourceNotFoundException("Картинка не найдена");
        }
        return path;
    }

    private static long fileSize(Path path) {
        try {
            return Files.size(path);
        } catch (IOException e) {
            log.error("Не удалось прочитать размер картинки: {}", path, e);
            throw new StorageUnavailableException("Хранилище картинок недоступно. Попробуйте позже.", e);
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
            // Стрим на диск: файл целиком в память не читается.
            Files.copy(in, target);
            if (Files.size(target) != file.getSize()) {
                throw new IOException("записано " + Files.size(target) + " байт из " + file.getSize());
            }
        } catch (IOException e) {
            log.error("Не удалось записать картинку на диск: {}", target, e);
            deleteFromDiskQuietly(target);
            throw new StorageUnavailableException("Хранилище картинок недоступно. Попробуйте позже.", e);
        }
    }

    private static void deleteFromDiskQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException e) {
            log.error("Не удалось удалить картинку с диска: {}", path, e);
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

    private static String originalFilename(MultipartFile file, String extension) {
        String name = file.getOriginalFilename();
        if (name == null || name.isBlank()) {
            return "image." + extension;
        }
        // Некоторые браузеры присылают путь целиком — оставляем только имя.
        int separator = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
        String filename = name.substring(separator + 1).trim();
        return filename.length() > MAX_FILENAME_LENGTH ? filename.substring(0, MAX_FILENAME_LENGTH) : filename;
    }

    private static ImageFileUploadResponse toResponse(ImageFile imageFile) {
        return ImageFileUploadResponse.builder()
                .publicId(imageFile.getPublicId().toString())
                .url(ImageFileUrls.url(imageFile.getPublicId()))
                .originalFilename(imageFile.getOriginalFilename())
                .mimeType(imageFile.getMimeType())
                .sizeBytes(imageFile.getSizeBytes())
                .build();
    }
}
