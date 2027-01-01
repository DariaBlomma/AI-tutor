package com.aitutor.backend.repositories.vocabulary;

import com.aitutor.backend.entities.VocabularyAttemptWord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface VocabularyAttemptWordRepository extends JpaRepository<VocabularyAttemptWord, Long> {

    /** Ученик, которому принадлежит ответ с этой записью, — права прослушивания (audio_files). */
    @Query("SELECT w.attempt.studentId FROM VocabularyAttemptWord w WHERE w.audioFile.id = :audioFileId")
    Optional<Long> findStudentIdByAudioFileId(@Param("audioFileId") Long audioFileId);

    /** publicId записей, на которые ссылаются ответы попыток, — пакетовая проверка ссылок в cleanup аудио. */
    @Query("SELECT w.audioFile.publicId FROM VocabularyAttemptWord w WHERE w.audioFile IS NOT NULL")
    List<UUID> findReferencedAudioPublicIds();

    /** Попытки, в которых есть ответы по строкам словаря, — пересчёт их totals после удаления строк. */
    @Query("SELECT DISTINCT w.attempt.id FROM VocabularyAttemptWord w WHERE w.wordId IN :wordIds")
    List<Long> findAttemptIdsByWordIds(@Param("wordIds") Collection<Long> wordIds);
}
