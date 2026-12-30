package com.aitutor.backend.services.theory;

import com.aitutor.backend.dto.theory.TheoryBlockRequest;
import com.aitutor.backend.entities.TheoryBlock;
import com.aitutor.backend.entities.TaskType;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.TheoryMapper;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.aitutor.backend.repositories.theory.TheoryBlockRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/** Библиотека блоков теории: общая для учителей, владелец правит своё, грам-тип обязателен. */
@ExtendWith(MockitoExtension.class)
class TheoryServiceTest {

    @Mock
    private TheoryBlockRepository theoryBlockRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private TaskTypeRepository taskTypeRepository;

    private TheoryService theoryService;

    @BeforeEach
    void setUp() {
        theoryService = new TheoryService(theoryBlockRepository, userRepository, taskTypeRepository, new TheoryMapper());
    }

    @Test
    void list_sharesAllTeachersBlocks_isOwnedMarksOwner() {
        TheoryBlock own = TheoryBlock.builder().id(1L).title("Own")
                .teacher(User.builder().id(10L).build()).build();
        TheoryBlock foreign = TheoryBlock.builder().id(2L).title("Foreign")
                .teacher(User.builder().id(99L).build()).build();
        when(theoryBlockRepository.findAllByDeletedAtIsNullOrderByCreatedAtDesc())
                .thenReturn(List.of(own, foreign));

        var responses = theoryService.list(10L);

        assertThat(responses).hasSize(2);
        assertThat(responses.get(0).isOwned()).isTrue();
        assertThat(responses.get(1).isOwned()).isFalse();
    }

    @Test
    void create_savesBlockWithGrammarType() {
        User teacher = User.builder().id(10L).build();
        TaskType grammarType = TaskType.builder().id(5L).build();
        when(userRepository.findActiveById(10L)).thenReturn(Optional.of(teacher));
        when(taskTypeRepository.findAllByIdInAndDeletedAtIsNull(List.of(5L))).thenReturn(List.of(grammarType));
        when(theoryBlockRepository.saveAndFlush(any(TheoryBlock.class)))
                .thenAnswer(invocation -> {
                    TheoryBlock block = invocation.getArgument(0);
                    block.setId(1L);
                    block.setCreatedAt(Instant.now());
                    block.setUpdatedAt(Instant.now());
                    return block;
                });

        var response = theoryService.create(
                new TheoryBlockRequest(List.of("/image/files/abc"), "To be: am/is/are", 5L), 10L);

        assertThat(response.getId()).isEqualTo(1L);
        assertThat(response.getGrammarTypeId()).isEqualTo(5L);
        assertThat(response.getImages()).containsExactly("/image/files/abc");
        assertThat(response.getText()).isEqualTo("To be: am/is/are");
    }

    @Test
    void create_unknownGrammarType_throwsInvalidRequest() {
        User teacher = User.builder().id(10L).build();
        when(userRepository.findActiveById(10L)).thenReturn(Optional.of(teacher));
        when(taskTypeRepository.findAllByIdInAndDeletedAtIsNull(List.of(404L))).thenReturn(List.of());

        assertThatThrownBy(() -> theoryService.create(
                new TheoryBlockRequest(List.of("/image/files/x"), null, 404L), 10L))
                .isInstanceOf(com.aitutor.backend.exceptions.InvalidRequestException.class)
                .hasMessageContaining("Грамматический тип");
    }

    @Test
    void update_onlyForOwner() {
        TheoryBlock block = TheoryBlock.builder().id(1L).teacher(User.builder().id(10L).build())
                .title("Old").images(List.of("/image/files/old")).text("Old text").build();
        when(theoryBlockRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(block));
        when(taskTypeRepository.findAllByIdInAndDeletedAtIsNull(List.of(5L)))
                .thenReturn(List.of(TaskType.builder().id(5L).build()));

        var response = theoryService.update(1L,
                new TheoryBlockRequest(List.of("/image/files/new"), "New text", 5L), 10L);

        assertThat(response.getImages()).containsExactly("/image/files/new");
        assertThat(block.getText()).isEqualTo("New text");
        assertThatThrownBy(() -> theoryService.update(1L,
                new TheoryBlockRequest(List.of("/image/files/x"), null, 5L), 99L))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void update_unknownBlock_throwsNotFound() {
        when(theoryBlockRepository.findByIdAndDeletedAtIsNull(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> theoryService.update(404L,
                new TheoryBlockRequest(List.of("/image/files/x"), null, 5L), 10L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void delete_marksDeleted() {
        TheoryBlock block = TheoryBlock.builder().id(1L).teacher(User.builder().id(10L).build())
                .title("Old").images(List.of("/image/files/old")).text("Old text").build();
        when(theoryBlockRepository.findByIdAndDeletedAtIsNull(1L)).thenReturn(Optional.of(block));

        theoryService.delete(1L, 10L);

        assertThat(block.getDeletedAt()).isNotNull();
    }
}
