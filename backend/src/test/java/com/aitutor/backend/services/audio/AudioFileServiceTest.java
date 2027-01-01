package com.aitutor.backend.services.audio;

import com.aitutor.backend.configs.AppConfig;
import com.aitutor.backend.dto.audio.AudioFileUploadResponse;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.StudentWork;
import com.aitutor.backend.enums.TaskAssignmentStatus;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.audio.AudioFileRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptWordRepository;
import com.aitutor.backend.security.CustomUserDetails;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Аудиофайлы на сервере (AudioFileService): загрузка с определением формата по содержимому,
 * выдача плееру с Range и проверкой прав, удаление только без живых ссылок.
 */
@ExtendWith(MockitoExtension.class)
class AudioFileServiceTest {

    private static final long STUDENT_ID = 7L;
    private static final long TEACHER_ID = 5L;

    @TempDir
    Path storage;

    @Mock
    private AudioFileRepository audioFileRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private VocabularyAttemptWordRepository vocabularyAttemptWordRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private AudioReferenceChecker referenceChecker;

    private AudioFileService service;

    @BeforeEach
    void setUp() {
        AppConfig appConfig = new AppConfig();
        appConfig.getAudio().setStoragePath(storage.toString());
        service = new AudioFileService(appConfig, audioFileRepository, taskRepository, studentWorkRepository,
                vocabularyAttemptWordRepository, userRepository, new ObjectMapper(), List.of(referenceChecker));
        service.initStorage();
    }

    // ---------- upload ----------

    @Test
    void upload_rejectsEmptyFile() {
        assertThatThrownBy(() -> service.upload(audio("a.mp3", new byte[0]), teacher()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("Файл не выбран");
    }

    @Test
    void upload_rejectsNonAudio() throws IOException {
        byte[] pdf = "%PDF-1.7 not audio at all".getBytes(StandardCharsets.ISO_8859_1);

        assertThatThrownBy(() -> service.upload(audio("track.mp3", pdf), teacher()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage(AudioFileService.UNSUPPORTED_FORMAT_MESSAGE);
        assertThat(storageFiles()).isEmpty();
    }

    @Test
    void upload_rejectsWav_evenThoughDetectorKnowsIt() {
        byte[] wav = hex("52 49 46 46 24 08 00 00 57 41 56 45 66 6D 74 20");

        assertThatThrownBy(() -> service.upload(audio("track.wav", wav), teacher()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage(AudioFileService.UNSUPPORTED_FORMAT_MESSAGE);
    }

    @Test
    void upload_webm_typeComesFromContent_notFromNameOrContentType() throws IOException {
        // Запись браузера, переименованная в .mp3 и присланная с Content-Type audio/mpeg.
        byte[] webm = hex("1A 45 DF A3 9F 42 86 81 01 42 F7 81 01 00 00 08 85");
        when(audioFileRepository.saveAndFlush(any(AudioFile.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AudioFileUploadResponse response = service.upload(
                new MockMultipartFile("file", "record.mp3", "audio/mpeg", webm), teacher());

        assertThat(response.getUrl()).isEqualTo("/audio/files/" + response.getPublicId());
        assertThat(response.getMimeType()).isEqualTo("audio/webm");
        assertThat(response.getOriginalFilename()).isEqualTo("record.mp3");
        assertThat(response.getSizeBytes()).isEqualTo(webm.length);

        ArgumentCaptor<AudioFile> saved = ArgumentCaptor.forClass(AudioFile.class);
        verify(audioFileRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getStorageFilename()).isEqualTo(response.getPublicId() + ".webm");
        assertThat(storageFiles()).containsExactly(response.getPublicId() + ".webm");
        assertThat(Files.readAllBytes(storage.resolve(response.getPublicId() + ".webm"))).isEqualTo(webm);
    }

    @Test
    void upload_m4a_ftypBox() throws IOException {
        byte[] m4a = hex("00 00 00 18 66 74 79 70 4D 34 41 20 00 00 00 00 6D 6F 6F 76");
        when(audioFileRepository.saveAndFlush(any(AudioFile.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AudioFileUploadResponse response = service.upload(audio("Track.M4A", m4a), teacher());

        assertThat(response.getMimeType()).isEqualTo("audio/mp4");
        assertThat(storageFiles()).containsExactly(response.getPublicId() + ".m4a");
    }

    @Test
    void upload_stripsPathFromOriginalFilename() {
        when(audioFileRepository.saveAndFlush(any(AudioFile.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AudioFileUploadResponse response = service.upload(
                new MockMultipartFile("file", "C:\\Users\\Daria\\Music\\Track.MP3", "audio/mpeg", mp3()), teacher());

        assertThat(response.getOriginalFilename()).isEqualTo("Track.MP3");
    }

    @Test
    void upload_removesFileFromDisk_whenInsertFails() throws IOException {
        when(audioFileRepository.saveAndFlush(any(AudioFile.class))).thenThrow(new RuntimeException("db is down"));

        assertThatThrownBy(() -> service.upload(audio("a.mp3", mp3()), teacher()))
                .isInstanceOf(RuntimeException.class)
                .hasMessage("db is down");
        // Иначе на диске остался бы файл без строки в БД — cleanup его не найдёт.
        assertThat(storageFiles()).isEmpty();
    }

    // ---------- stream: права ----------

    @Test
    void stream_studentWithoutAssignment_gets404() throws IOException {
        stubExistingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));

        assertThatThrownBy(() -> service.stream(PUBLIC_ID, student(), null, new MockHttpServletResponse()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void stream_studentWithAssignment_getsRangeSlice() throws IOException {
        stubExistingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        when(taskRepository.existsStudentWorkByAudioUrl("/audio/files/" + PUBLIC_ID, STUDENT_ID)).thenReturn(true);
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, student(), "bytes=2-5", response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.PARTIAL_CONTENT.value());
        assertThat(response.getContentAsString(StandardCharsets.ISO_8859_1)).isEqualTo("2345");
        assertThat(response.getHeader(HttpHeaders.CONTENT_RANGE)).isEqualTo("bytes 2-5/10");
        assertThat(response.getHeader(HttpHeaders.CONTENT_TYPE)).isEqualTo("audio/mpeg");
        assertThat(response.getHeader(HttpHeaders.ACCEPT_RANGES)).isEqualTo("bytes");
        assertThat(response.getHeader(HttpHeaders.CACHE_CONTROL)).isEqualTo("private, no-store");
        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION)).isEqualTo("inline");
        assertThat(response.getHeader(HttpHeaders.CONTENT_LENGTH)).isEqualTo("4");
    }

    @Test
    void stream_teacher_getsWholeFileWithoutAssignmentCheck() throws IOException {
        stubExistingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, teacher(), null, response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK.value());
        assertThat(response.getContentAsString(StandardCharsets.ISO_8859_1)).isEqualTo("0123456789");
        // Без Accept-Ranges/Content-Length на первом ответе перемотка в <audio> не работает.
        assertThat(response.getHeader(HttpHeaders.ACCEPT_RANGES)).isEqualTo("bytes");
        assertThat(response.getHeader(HttpHeaders.CONTENT_LENGTH)).isEqualTo("10");
        assertThat(response.getHeader(HttpHeaders.CONTENT_RANGE)).isNull();
        verifyNoInteractions(taskRepository);
    }

    @Test
    void stream_rangeBeyondFileSize_gets416() throws IOException {
        stubExistingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, teacher(), "bytes=100-200", response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.REQUESTED_RANGE_NOT_SATISFIABLE.value());
        assertThat(response.getHeader(HttpHeaders.CONTENT_RANGE)).isEqualTo("bytes */10");
    }

    @Test
    void stream_malformedRange_wholeFile() throws IOException {
        stubExistingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, teacher(), "bytes=abc", response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK.value());
        assertThat(response.getContentAsString(StandardCharsets.ISO_8859_1)).isEqualTo("0123456789");
    }

    @Test
    void stream_suffixRange() throws IOException {
        stubExistingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, teacher(), "bytes=-3", response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.PARTIAL_CONTENT.value());
        assertThat(response.getContentAsString(StandardCharsets.ISO_8859_1)).isEqualTo("789");
        assertThat(response.getHeader(HttpHeaders.CONTENT_RANGE)).isEqualTo("bytes 7-9/10");
    }

    @Test
    void stream_rowWithoutFileOnDisk_gets404() {
        when(audioFileRepository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(storedAudio("missing.mp3")));

        assertThatThrownBy(() -> service.stream(PUBLIC_ID, teacher(), null, new MockHttpServletResponse()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void stream_anonymous_forbidden() {
        when(audioFileRepository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(storedAudio("x.mp3")));

        assertThatThrownBy(() -> service.stream(PUBLIC_ID, null, null, new MockHttpServletResponse()))
                .isInstanceOf(org.springframework.security.access.AccessDeniedException.class);
    }

    // ---------- assertAvailable (гонка cleanup vs сохранение задания) ----------

    @Test
    void assertAvailable_externalLink_nothingToCheck() {
        service.assertAvailable("{\"type\":\"AUDIO\",\"audioUrl\":\"https://drive.google.com/uc?id=abc\"}");
        service.assertAvailable(null);
        service.assertAvailable("{\"type\":\"TEXT\",\"text\":\"см. /audio/files/ в методичке\"}");

        verifyNoInteractions(audioFileRepository);
    }

    @Test
    void assertAvailable_fileRowDeletedByCleanup_400() {
        when(audioFileRepository.findByPublicIdForUpdate(PUBLIC_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.assertAvailable(serverContext()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage(AudioFileService.FILE_UNAVAILABLE_MESSAGE);
    }

    @Test
    void assertAvailable_rowExistsButFileMissing_400() {
        when(audioFileRepository.findByPublicIdForUpdate(PUBLIC_ID)).thenReturn(Optional.of(storedAudio("missing.mp3")));

        assertThatThrownBy(() -> service.assertAvailable(serverContext()))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessage(AudioFileService.FILE_UNAVAILABLE_MESSAGE);
    }

    @Test
    void assertAvailable_rowAndFileExist_passes() throws IOException {
        Files.write(storage.resolve("present.mp3"), mp3());
        when(audioFileRepository.findByPublicIdForUpdate(PUBLIC_ID)).thenReturn(Optional.of(storedAudio("present.mp3")));

        service.assertAvailable(serverContext());
    }

    @Test
    void extractUploadedPublicId_serverUrlInLegacyKeyOrMalformed_400() {
        assertThatThrownBy(() -> service.extractUploadedPublicId(
                "{\"type\":\"AUDIO\",\"url\":\"/audio/files/" + PUBLIC_ID + "\"}"))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service.extractUploadedPublicId(
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/not-a-uuid\"}"))
                .isInstanceOf(InvalidRequestException.class);
        assertThatThrownBy(() -> service.extractUploadedPublicId("{not json /audio/files/"))
                .isInstanceOf(InvalidRequestException.class);
    }

    @Test
    void extractUploadedPublicId_externalLinkOrNoAudio_null() {
        assertThat(service.extractUploadedPublicId("{\"type\":\"AUDIO\",\"audioUrl\":\"https://a.mp3\"}")).isNull();
        assertThat(service.extractUploadedPublicId("{\"type\":\"TEXT\",\"text\":\"x\"}")).isNull();
    }

    // ---------- deleteIfUnreferenced ----------

    @Test
    void deleteIfUnreferenced_stillReferenced_keepsFileAndRow() throws IOException {
        Path file = Files.write(storage.resolve("used.mp3"), mp3());
        when(audioFileRepository.findByPublicIdForUpdate(PUBLIC_ID)).thenReturn(Optional.of(storedAudio("used.mp3")));
        when(referenceChecker.isReferenced(any(AudioFile.class))).thenReturn(true);

        assertThat(service.deleteIfUnreferenced(PUBLIC_ID)).isFalse();

        verify(audioFileRepository, never()).delete(any(AudioFile.class));
        assertThat(file).exists();
    }

    @Test
    void deleteIfUnreferenced_noReferences_removesRowAndFile() throws IOException {
        Path file = Files.write(storage.resolve("orphan.mp3"), mp3());
        AudioFile stored = storedAudio("orphan.mp3");
        when(audioFileRepository.findByPublicIdForUpdate(PUBLIC_ID)).thenReturn(Optional.of(stored));
        when(referenceChecker.isReferenced(stored)).thenReturn(false);

        assertThat(service.deleteIfUnreferenced(PUBLIC_ID)).isTrue();

        verify(audioFileRepository).delete(stored);
        assertThat(file).doesNotExist();
    }

    @Test
    void deleteIfUnreferenced_rowAlreadyGone_nothingHappens() {
        when(audioFileRepository.findByPublicIdForUpdate(PUBLIC_ID)).thenReturn(Optional.empty());

        assertThat(service.deleteIfUnreferenced(PUBLIC_ID)).isFalse();
        verifyNoInteractions(referenceChecker);
    }

    // ---------- записи ответов учеников ----------

    @Test
    void storeStudentRecording_savesFileBoundToWork() throws IOException {
        byte[] webm = hex("1A 45 DF A3 9F 42 86 81 01 42 F7 81 01 00 00 08 85");
        when(audioFileRepository.saveAndFlush(any(AudioFile.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AudioFile saved = service.storeStudentRecording(
                new MockMultipartFile("file", "recording.webm", "audio/webm", webm), WORK_ID, 95, STUDENT_ID);

        assertThat(saved.getEntityType()).isEqualTo(AudioFileService.STUDENT_WORK_ENTITY_TYPE);
        assertThat(saved.getEntityId()).isEqualTo(WORK_ID);
        assertThat(saved.getDurationSeconds()).isEqualTo(95);
        assertThat(saved.getMimeType()).isEqualTo("audio/webm");
        // Файл учителя остаётся без привязки: общий store не трогает его поля.
        assertThat(storageFiles()).containsExactly(saved.getPublicId() + ".webm");
    }

    @Test
    void upload_teacherFile_hasNoOwnerBinding() {
        when(audioFileRepository.saveAndFlush(any(AudioFile.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.upload(audio("a.mp3", mp3()), teacher());

        ArgumentCaptor<AudioFile> saved = ArgumentCaptor.forClass(AudioFile.class);
        verify(audioFileRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getEntityType()).isNull();
        assertThat(saved.getValue().getEntityId()).isNull();
        assertThat(saved.getValue().getDurationSeconds()).isNull();
    }

    @Test
    void stream_studentOwnRecording_getsFile() throws IOException {
        stubRecordingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        when(studentWorkRepository.existsByIdAndStudentIdAndDeletedAtIsNull(WORK_ID, STUDENT_ID)).thenReturn(true);
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, student(), null, response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK.value());
        assertThat(response.getContentAsString(StandardCharsets.ISO_8859_1)).isEqualTo("0123456789");
        // Запись — не аудио задания: проверка назначения не нужна.
        verifyNoInteractions(taskRepository);
    }

    @Test
    void stream_studentForeignRecording_gets404() throws IOException {
        stubRecordingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        when(studentWorkRepository.existsByIdAndStudentIdAndDeletedAtIsNull(WORK_ID, STUDENT_ID)).thenReturn(false);

        assertThatThrownBy(() -> service.stream(PUBLIC_ID, student(), null, new MockHttpServletResponse()))
                .isInstanceOf(ResourceNotFoundException.class);
        verifyNoInteractions(taskRepository);
    }

    @Test
    void stream_teacher_getsStudentRecordingWithoutOwnerCheck() throws IOException {
        stubRecordingFile("0123456789".getBytes(StandardCharsets.ISO_8859_1));
        MockHttpServletResponse response = new MockHttpServletResponse();

        service.stream(PUBLIC_ID, teacher(), null, response);

        assertThat(response.getStatus()).isEqualTo(HttpStatus.OK.value());
        verifyNoInteractions(taskRepository, studentWorkRepository);
    }

    @Test
    void purgeStudentRecording_reviewedBeforeCutoff_removesFileAndMarksWork() throws IOException {
        Path file = Files.write(storage.resolve("rec.webm"), mp3());
        AudioFile recording = studentRecording("rec.webm");
        StudentWork work = reviewedWork(Instant.now().minus(Duration.ofDays(10)));
        when(studentWorkRepository.findById(WORK_ID)).thenReturn(Optional.of(work));

        assertThat(service.purgeStudentRecording(recording, Instant.now().minus(Duration.ofDays(7)))).isTrue();

        verify(audioFileRepository).delete(recording);
        verify(studentWorkRepository).save(work);
        assertThat(work.getRecordingPurgedAt()).isNotNull();
        assertThat(file).doesNotExist();
    }

    @Test
    void purgeStudentRecording_reviewedAfterCutoff_keepsRecording() throws IOException {
        Path file = Files.write(storage.resolve("rec.webm"), mp3());
        AudioFile recording = studentRecording("rec.webm");
        when(studentWorkRepository.findById(WORK_ID))
                .thenReturn(Optional.of(reviewedWork(Instant.now().minus(Duration.ofDays(1)))));

        assertThat(service.purgeStudentRecording(recording, Instant.now().minus(Duration.ofDays(7)))).isFalse();

        verify(audioFileRepository, never()).delete(any(AudioFile.class));
        verify(studentWorkRepository, never()).save(any(StudentWork.class));
        assertThat(file).exists();
    }

    @Test
    void purgeStudentRecording_pendingReview_keepsRecording() throws IOException {
        Path file = Files.write(storage.resolve("rec.webm"), mp3());
        StudentWork pending = StudentWork.builder().id(WORK_ID).status(TaskAssignmentStatus.PENDING_REVIEW).build();
        when(studentWorkRepository.findById(WORK_ID)).thenReturn(Optional.of(pending));

        assertThat(service.purgeStudentRecording(studentRecording("rec.webm"), Instant.now())).isFalse();

        verify(audioFileRepository, never()).delete(any(AudioFile.class));
        assertThat(file).exists();
    }

    @Test
    void purgeStudentRecording_notAStudentRecording_nothingHappens() {
        assertThat(service.purgeStudentRecording(storedAudio("task.mp3"), Instant.now())).isFalse();

        verifyNoInteractions(audioFileRepository, studentWorkRepository);
    }

    // ---------- helpers ----------

    private static final Long WORK_ID = 42L;

    private static final UUID PUBLIC_ID = UUID.fromString("3f2c9a1e-5a3b-4c7d-9e1f-2b3c4d5e6f70");

    private static StudentWork reviewedWork(Instant completedAt) {
        return StudentWork.builder()
                .id(WORK_ID)
                .status(TaskAssignmentStatus.COMPLETED)
                .completedAt(completedAt)
                .build();
    }

    private static AudioFile studentRecording(String storageFilename) {
        return AudioFile.builder()
                .id(2L)
                .publicId(PUBLIC_ID)
                .originalFilename("recording.webm")
                .mimeType("audio/webm")
                .sizeBytes(10L)
                .storageFilename(storageFilename)
                .entityType(AudioFileService.STUDENT_WORK_ENTITY_TYPE)
                .entityId(WORK_ID)
                .durationSeconds(95)
                .build();
    }

    private void stubRecordingFile(byte[] content) throws IOException {
        Files.write(storage.resolve("rec.webm"), content);
        when(audioFileRepository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(studentRecording("rec.webm")));
    }

    private static String serverContext() {
        return "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/" + PUBLIC_ID + "\",\"transcript\":\"<p>x</p>\"}";
    }

    private static AudioFile storedAudio(String storageFilename) {
        return AudioFile.builder()
                .id(1L)
                .publicId(PUBLIC_ID)
                .originalFilename("a.mp3")
                .mimeType("audio/mpeg")
                .sizeBytes(10L)
                .storageFilename(storageFilename)
                .build();
    }

    private void stubExistingFile(byte[] content) throws IOException {
        Files.write(storage.resolve("track.mp3"), content);
        when(audioFileRepository.findByPublicId(PUBLIC_ID)).thenReturn(Optional.of(storedAudio("track.mp3")));
    }

    private List<String> storageFiles() throws IOException {
        try (var files = Files.list(storage)) {
            return files.map(path -> path.getFileName().toString()).sorted().toList();
        }
    }

    private static MockMultipartFile audio(String filename, byte[] content) {
        return new MockMultipartFile("file", filename, "application/octet-stream", content);
    }

    private static byte[] mp3() {
        return hex("49 44 33 04 00 00 00 00 00 00 00 0A 00 00");
    }

    private static byte[] hex(String value) {
        String[] parts = value.split(" ");
        byte[] result = new byte[parts.length];
        for (int i = 0; i < parts.length; i++) {
            result[i] = (byte) Integer.parseInt(parts[i], 16);
        }
        return result;
    }

    private static CustomUserDetails teacher() {
        return new CustomUserDetails(TEACHER_ID, "teacher", UserRole.TEACHER);
    }

    private static CustomUserDetails student() {
        return new CustomUserDetails(STUDENT_ID, "student", UserRole.STUDENT);
    }
}
