package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.Vocabulary;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VocabularyRepository extends JpaRepository<Vocabulary, Long> {

    /** Словарики урока (без удалённых) — для будущего просмотра. */
    List<Vocabulary> findByLessonIdAndDeletedAtIsNull(Long lessonId);
}
