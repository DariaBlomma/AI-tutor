package com.aitutor.backend.services.task;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.dto.task.TaskUpdateRequest;
import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.enums.CefrLevel;
import com.aitutor.backend.enums.TaskMechanic;
import com.aitutor.backend.helpers.PublicIdGenerator;
import com.aitutor.backend.mappers.TaskMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.StudentWorkRepository;
import com.aitutor.backend.repositories.TopicRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.ExamMechanicRepository;
import com.aitutor.backend.repositories.task.TaskRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.aitutor.backend.services.audio.AudioFileService;
import com.aitutor.backend.services.course.CourseService;
import com.aitutor.backend.services.task.format.FormatValidatorRegistry;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Жизненный цикл загруженного аудиофайла в задании (TaskService): при замене аудио старый файл
 * удаляется после записи нового context; при мягком удалении задания файл освобождается
 * только если на него больше нет живых ссылок (решает AudioFileService).
 */
@ExtendWith(MockitoExtension.class)
class TaskServiceAudioFileTest {

    private static final Long TASK_ID = 1L;
    private static final Long TEACHER_ID = 5L;
    private static final UUID OLD_AUDIO = UUID.fromString("3f2c9a1e-5a3b-4c7d-9e1f-2b3c4d5e6f70");
    private static final UUID NEW_AUDIO = UUID.fromString("9d8c7b6a-5f4e-4d3c-9b2a-1c0d9e8f7a6b");
    private static final String OLD_CONTEXT = serverAudioContext(OLD_AUDIO);
    private static final String NEW_CONTEXT = serverAudioContext(NEW_AUDIO);

    @Mock
    private TaskRepository taskRepository;
    @Mock
    private TopicRepository topicRepository;
    @Mock
    private TaskTypeRepository taskTypeRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private StudentWorkRepository studentWorkRepository;
    @Mock
    private StudentProfileRepository studentProfileRepository;
    @Mock
    private TaskMapper taskMapper;
    @Mock
    private CourseService courseService;
    @Mock
    private TaskPreviewBuilder previewBuilder;
    @Mock
    private TaskContentValidator contentValidator;
    @Mock
    private PublicIdGenerator publicIdGenerator;
    @Mock
    private ExamMechanicRepository examMechanicRepository;
    @Mock
    private FormatValidatorRegistry formatValidatorRegistry;
    @Mock
    private AudioFileService audioFileService;
    @Mock
    private com.aitutor.backend.services.image.ImageFileService imageFileService;

    @InjectMocks
    private TaskService service;

    @Test
    void delete_uploadedAudio_softDeleteIsFlushedBeforeFileCleanup() {
        Task task = task(OLD_CONTEXT);
        when(taskRepository.findWithRelationsById(TASK_ID)).thenReturn(Optional.of(task));
        when(audioFileService.extractUploadedPublicId(OLD_CONTEXT)).thenReturn(OLD_AUDIO);

        service.delete(TASK_ID, TEACHER_ID);

        assertThat(task.getDeletedAt()).isNotNull();
        // Проверка ссылок идёт в БД — soft delete должен быть записан до неё.
        InOrder inOrder = inOrder(taskRepository, audioFileService);
        inOrder.verify(taskRepository).flush();
        inOrder.verify(audioFileService).deleteIfUnreferenced(OLD_AUDIO);
    }

    @Test
    void delete_externalLink_noFileCleanup() {
        Task task = task("{\"type\":\"AUDIO\",\"audioUrl\":\"https://drive.google.com/uc?id=abc\"}");
        when(taskRepository.findWithRelationsById(TASK_ID)).thenReturn(Optional.of(task));
        when(audioFileService.extractUploadedPublicId(task.getContext())).thenReturn(null);

        service.delete(TASK_ID, TEACHER_ID);

        assertThat(task.getDeletedAt()).isNotNull();
        verify(audioFileService, never()).deleteIfUnreferenced(any());
        verify(taskRepository, never()).flush();
    }

    @Test
    void update_audioReplaced_newFileChecked_oldFileRemovedAfterFlush() {
        Task task = task(OLD_CONTEXT);
        when(taskRepository.findWithRelationsById(TASK_ID)).thenReturn(Optional.of(task));
        when(audioFileService.extractUploadedPublicId(OLD_CONTEXT)).thenReturn(OLD_AUDIO);
        when(audioFileService.extractUploadedPublicId(NEW_CONTEXT)).thenReturn(NEW_AUDIO);
        stubUnlockedUpdate();

        service.update(TASK_ID, updateRequest(NEW_CONTEXT), TEACHER_ID);

        assertThat(task.getContext()).isEqualTo(NEW_CONTEXT);
        verify(audioFileService).assertAvailable(NEW_CONTEXT);
        InOrder inOrder = inOrder(taskRepository, audioFileService);
        inOrder.verify(taskRepository).flush();
        inOrder.verify(audioFileService).deleteIfUnreferenced(OLD_AUDIO);
    }

    @Test
    void update_sameAudio_noFileCleanup() {
        Task task = task(OLD_CONTEXT);
        when(taskRepository.findWithRelationsById(TASK_ID)).thenReturn(Optional.of(task));
        // Тот же файл: context отличается только пробелами.
        when(audioFileService.extractUploadedPublicId(OLD_CONTEXT)).thenReturn(OLD_AUDIO);
        when(audioFileService.extractUploadedPublicId(OLD_CONTEXT + " ")).thenReturn(OLD_AUDIO);
        stubUnlockedUpdate();

        service.update(TASK_ID, updateRequest(OLD_CONTEXT + " "), TEACHER_ID);

        verify(audioFileService, never()).assertAvailable(any());
        verify(audioFileService, never()).deleteIfUnreferenced(any());
        verify(taskRepository, never()).flush();
    }

    @Test
    void update_uploadedAudioReplacedByLink_oldFileRemoved() {
        Task task = task(OLD_CONTEXT);
        String linkContext = "{\"type\":\"AUDIO\",\"audioUrl\":\"https://drive.google.com/uc?id=abc\"}";
        when(taskRepository.findWithRelationsById(TASK_ID)).thenReturn(Optional.of(task));
        when(audioFileService.extractUploadedPublicId(OLD_CONTEXT)).thenReturn(OLD_AUDIO);
        when(audioFileService.extractUploadedPublicId(linkContext)).thenReturn(null);
        stubUnlockedUpdate();

        service.update(TASK_ID, updateRequest(linkContext), TEACHER_ID);

        // Проверка «новый файл существует» вызывается, но для ссылки она ничего не делает.
        verify(audioFileService).assertAvailable(linkContext);
        InOrder inOrder = inOrder(taskRepository, audioFileService);
        inOrder.verify(taskRepository).flush();
        inOrder.verify(audioFileService).deleteIfUnreferenced(OLD_AUDIO);
    }

    // ---------- helpers ----------

    private static String serverAudioContext(UUID publicId) {
        return "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/" + publicId + "\",\"transcript\":\"<p>x</p>\"}";
    }

    private static Task task(String context) {
        return Task.builder()
                .id(TASK_ID)
                .publicId("TSK-1")
                .context(context)
                .mechanic(TaskMechanic.MATCHING)
                .createdBy(User.builder().id(TEACHER_ID).build())
                .build();
    }

    private static TaskUpdateRequest updateRequest(String context) {
        return TaskUpdateRequest.builder()
                .name("Listening")
                .instruction("")
                .context(context)
                .items(List.of(TaskItemRequest.builder().build()))
                .levels(Set.of(CefrLevel.B1))
                .mechanic(TaskMechanic.MATCHING)
                .examType(null)
                .examMechanicId(null)
                .topicIds(null)
                .taskTypeIds(Set.of(3L))
                .courseIds(Set.of())
                .build();
    }

    /** Задание без работ учеников (context не заблокирован), обычное (examType=NONE), один активный тип. */
    private void stubUnlockedUpdate() {
        when(studentWorkRepository.existsByTaskIdAndDeletedAtIsNullAndStatusIn(any(), any())).thenReturn(false);
        when(studentWorkRepository.existsByTaskIdAndStatus(any(), any())).thenReturn(false);
        when(taskTypeRepository.findAllByIdInAndDeletedAtIsNull(any()))
                .thenReturn(List.of(TaskType.builder().id(3L).name("Аудирование").isActive(true).build()));
        when(taskMapper.toEntity(any(TaskItemRequest.class))).thenAnswer(invocation -> new TaskItem());
    }
}
