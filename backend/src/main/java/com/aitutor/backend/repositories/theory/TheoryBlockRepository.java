package com.aitutor.backend.repositories.theory;

import com.aitutor.backend.entities.TheoryBlock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TheoryBlockRepository extends JpaRepository<TheoryBlock, Long> {

    /**
     * Библиотека блоков теории — общая для всех учителей (новые сначала).
     * Редактировать/удалять может только владелец; уроки могут ссылаться на любой блок.
     */
    List<TheoryBlock> findAllByDeletedAtIsNullOrderByCreatedAtDesc();

    Optional<TheoryBlock> findByIdAndDeletedAtIsNull(Long id);

    /** Блоки теории для секций THEORY урока — только неудалённые (владение не требуется). */
    List<TheoryBlock> findAllByIdInAndDeletedAtIsNull(List<Long> ids);
}
