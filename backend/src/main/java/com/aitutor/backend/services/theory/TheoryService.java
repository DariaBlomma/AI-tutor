package com.aitutor.backend.services.theory;

import com.aitutor.backend.dto.theory.TheoryBlockRequest;
import com.aitutor.backend.dto.theory.TheoryBlockResponse;
import com.aitutor.backend.entities.TheoryBlock;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.TheoryMapper;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.task.TaskTypeRepository;
import com.aitutor.backend.repositories.theory.TheoryBlockRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/**
 * Библиотека блоков теории — общая для всех учителей: читать видят все, менять
 * (create/update/delete) может учитель свои блоки; уроки ссылаются на любой блок.
 * Блок привязан к грамматическому типу (task_types, как у заданий) — страница теории
 * фильтрует список по типу.
 */
@Service
@RequiredArgsConstructor
public class TheoryService {

    private final TheoryBlockRepository theoryBlockRepository;
    private final UserRepository userRepository;
    private final TaskTypeRepository taskTypeRepository;
    private final TheoryMapper theoryMapper;

    @Transactional(readOnly = true)
    public List<TheoryBlockResponse> list(Long teacherId) {
        return theoryBlockRepository.findAllByDeletedAtIsNullOrderByCreatedAtDesc().stream()
                .map(block -> theoryMapper.toResponse(block, block.getTeacher().getId().equals(teacherId)))
                .toList();
    }

    @Transactional
    public TheoryBlockResponse create(TheoryBlockRequest request, Long teacherId) {
        User teacher = userRepository.findActiveById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Учитель не найден: id=" + teacherId));
        TheoryBlock block = TheoryBlock.builder()
                .teacher(teacher)
                .grammarType(requireGrammarType(request.getGrammarTypeId()))
                .imageUrl(request.getImageUrl().trim())
                .text(request.getText() == null ? null : request.getText().trim())
                .build();
        return theoryMapper.toResponse(theoryBlockRepository.saveAndFlush(block), true);
    }

    @Transactional
    public TheoryBlockResponse update(Long id, TheoryBlockRequest request, Long teacherId) {
        TheoryBlock block = findOwnedActiveBlock(id, teacherId);
        block.setGrammarType(requireGrammarType(request.getGrammarTypeId()));
        block.setImageUrl(request.getImageUrl().trim());
        block.setText(request.getText() == null ? null : request.getText().trim());
        return theoryMapper.toResponse(block, true);
    }

    @Transactional
    public void delete(Long id, Long teacherId) {
        TheoryBlock block = findOwnedActiveBlock(id, teacherId);
        block.setDeletedAt(Instant.now());
    }

    /** Удалённые/несуществующие грам-типы привязывать нельзя (soft-delete справочника). */
    private com.aitutor.backend.entities.TaskType requireGrammarType(Long grammarTypeId) {
        return taskTypeRepository.findAllByIdInAndDeletedAtIsNull(List.of(grammarTypeId)).stream()
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException("Грамматический тип не найден или удалён"));
    }

    private TheoryBlock findOwnedActiveBlock(Long id, Long teacherId) {
        TheoryBlock block = theoryBlockRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new ResourceNotFoundException("Блок теории не найден: id=" + id));
        if (!block.getTeacher().getId().equals(teacherId)) {
            throw new AccessDeniedException("Блок теории принадлежит другому учителю");
        }
        return block;
    }
}
