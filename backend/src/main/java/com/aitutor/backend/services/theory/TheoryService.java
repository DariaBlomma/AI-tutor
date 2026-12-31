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
import com.aitutor.backend.security.SecurityUtils;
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

    /** Картинки: обрезка пробелов и отбрасывание пустых; минимум одна остаться должна. */
    private List<String> cleanImages(List<String> images) {
        List<String> cleaned = images.stream()
                .map(url -> url == null ? null : url.trim())
                .filter(url -> url != null && !url.isEmpty())
                .toList();
        if (cleaned.isEmpty()) {
            throw new InvalidRequestException("Загрузите хотя бы одну картинку блока теории");
        }
        return cleaned;
    }

    @Transactional
    public TheoryBlockResponse create(TheoryBlockRequest request, Long teacherId) {
        User teacher = userRepository.findActiveById(teacherId)
                .orElseThrow(() -> new ResourceNotFoundException("Учитель не найден: id=" + teacherId));
        TheoryBlock block = TheoryBlock.builder()
                .teacher(teacher)
                .grammarType(requireGrammarType(request.getGrammarTypeId()))
                .images(cleanImages(request.getImages()))
                .text(request.getText() == null ? null : request.getText().trim())
                .build();
        return theoryMapper.toResponse(theoryBlockRepository.saveAndFlush(block), true);
    }

    @Transactional
    public TheoryBlockResponse update(Long id, TheoryBlockRequest request, Long teacherId) {
        TheoryBlock block = findOwnedActiveBlock(id, teacherId);
        block.setGrammarType(requireGrammarType(request.getGrammarTypeId()));
        block.setImages(cleanImages(request.getImages()));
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
        if (!block.getTeacher().getId().equals(teacherId) && !SecurityUtils.isAdmin()) {
            throw new AccessDeniedException("Блок теории принадлежит другому учителю");
        }
        return block;
    }
}
