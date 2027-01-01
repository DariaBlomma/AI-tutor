package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyReviewAttemptResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewMarkRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewMarkResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyReviewWordResponse;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyAttemptWord;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.services.access.StudentAccessService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Проверка «Произношения» учителем: ученик записал аудио, попытка ждёт в PENDING_REVIEW. Учитель
 * выбирает ученика фильтром списка и слушает запись каждого слова, отмечая верно/неверно — отметка
 * сохраняется сразу (брошенную проверку можно продолжить), правок отметок нет. Последний отмеченный
 * слов завершает попытку (correctWords, reviewed_at/by) и двигает коробки Leitner и streak ученика.
 */
@Service
@RequiredArgsConstructor
public class VocabularyReviewService {

    private final VocabularyRepository vocabularyRepository;
    private final VocabularyAttemptRepository attemptRepository;
    private final UserRepository userRepository;
    private final StudentAccessService studentAccessService;
    private final VocabularyTrainingService trainingService;

    /** Сообщение, когда проверять нечего: попыток на проверке у ученика нет. */
    static final String NOTHING_TO_REVIEW_MESSAGE = "Все попытки уже проверены";

    // ---------- очередь ----------

    /**
     * Старейшая попытка ученика на проверке: словарь виден запрашивающему, ученик — свой (админ — любой).
     * Продолжение брошенной проверки: отмеченные слова в ответе уже с isCorrect.
     */
    @Transactional(readOnly = true)
    public VocabularyReviewAttemptResponse startOrResume(Long userId, Long vocabularyId, Long studentId) {
        Vocabulary vocabulary = vocabularyRepository.findByIdAndDeletedAtIsNull(vocabularyId)
                .orElseThrow(() -> new ResourceNotFoundException("Словарь не найден: id=" + vocabularyId));
        studentAccessService.assertTeacherOwnsStudent(userId, studentId);
        VocabularyAttempt attempt = attemptRepository
                .findFirstByVocabularyIdAndStudentIdAndStatusOrderByStartedAtAsc(
                        vocabularyId, studentId, VocabularyAttemptStatus.PENDING_REVIEW)
                .orElseThrow(() -> new InvalidRequestException(NOTHING_TO_REVIEW_MESSAGE));
        return toReviewResponse(attempt, vocabulary);
    }

    // ---------- отметка ----------

    /** Отметка слова верно/неверно; последний отмеченный слов завершает проверку и двигает прогресс. */
    @Transactional
    public VocabularyReviewMarkResponse mark(Long userId, Long attemptId, VocabularyReviewMarkRequest request) {
        VocabularyAttempt attempt = attemptRepository.findById(attemptId)
                .orElseThrow(() -> new ResourceNotFoundException("Попытка не найдена: id=" + attemptId));
        if (attempt.getStatus() != VocabularyAttemptStatus.PENDING_REVIEW) {
            throw new ConflictException("Эта попытка уже проверена");
        }
        studentAccessService.assertTeacherOwnsStudent(userId, attempt.getStudentId());
        VocabularyAttemptWord word = findWord(attempt, request.wordId());
        if (word.getIsCorrect() != null) {
            throw new ConflictException("Это слово уже проверено");
        }
        word.setIsCorrect(request.isCorrect());

        VocabularyReviewMarkResponse response = VocabularyReviewMarkResponse.builder()
                .attemptId(attempt.getId())
                .status(attempt.getStatus())
                .isCorrect(word.getIsCorrect())
                .build();
        if (attempt.getWords().stream().anyMatch(candidate -> candidate.getIsCorrect() == null)) {
            return response;
        }
        // Все слова отмечены: итог, отметивший и когда — и коробки Leitner со streak ученика.
        attempt.setCompletedAt(Instant.now());
        attempt.setStatus(VocabularyAttemptStatus.COMPLETED);
        attempt.setCorrectWords((int) attempt.getWords().stream()
                .filter(candidate -> Boolean.TRUE.equals(candidate.getIsCorrect()))
                .count());
        attempt.setReviewedAt(Instant.now());
        attempt.setReviewedBy(userId);
        trainingService.applyReviewProgress(attempt.getStudentId(), attempt, LocalDate.now());
        response.setStatus(attempt.getStatus());
        response.setCorrectWords(attempt.getCorrectWords());
        return response;
    }

    // ---------- маппинг ----------

    /** Тексты слов и записи — из попытки и словаря; слова без строки словаря (удалены) пропадают. */
    private VocabularyReviewAttemptResponse toReviewResponse(VocabularyAttempt attempt, Vocabulary vocabulary) {
        Map<Long, VocabularyWord> dictionaryById = new HashMap<>();
        for (VocabularyWord word : vocabulary.getWords()) {
            dictionaryById.put(word.getId(), word);
        }
        User student = userRepository.findActiveById(attempt.getStudentId()).orElse(null);
        List<VocabularyReviewWordResponse> words = attempt.getWords().stream()
                .filter(word -> dictionaryById.containsKey(word.getWordId()))
                .map(word -> toReviewWord(word, dictionaryById.get(word.getWordId())))
                .toList();
        return VocabularyReviewAttemptResponse.builder()
                .attemptId(attempt.getId())
                .studentId(attempt.getStudentId())
                .studentName(student == null ? null : VocabularyMapper.studentDisplayName(student))
                .status(attempt.getStatus())
                .startedAt(attempt.getStartedAt())
                .completedAt(attempt.getCompletedAt())
                .correctWords(attempt.getCorrectWords())
                .vocabularyTitle(vocabulary.getTitle())
                .words(words)
                .build();
    }
    private static VocabularyReviewWordResponse toReviewWord(VocabularyAttemptWord word, VocabularyWord dictionary) {
        return VocabularyReviewWordResponse.builder()
                .id(word.getId())
                .sortOrder(word.getSortOrder())
                .word(dictionary.getWord())
                .transcription(dictionary.getTranscription())
                .translation(dictionary.getTranslation())
                .audioUrl(word.getAudioFile() == null ? null : AudioFileUrls.url(word.getAudioFile().getPublicId()))
                .isCorrect(word.getIsCorrect())
                .build();
    }

    private static VocabularyAttemptWord findWord(VocabularyAttempt attempt, Long attemptWordId) {
        return attempt.getWords().stream()
                .filter(word -> word.getId().equals(attemptWordId))
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException("Слова нет в этой попытке: id=" + attemptWordId));
    }
}
