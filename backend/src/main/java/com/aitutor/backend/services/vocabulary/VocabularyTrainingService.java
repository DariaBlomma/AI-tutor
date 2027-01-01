package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyAnswerRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyAnswerResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptReportResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptReportWordResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptSessionResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyAttemptWordResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyMatchingWordResponse;
import com.aitutor.backend.entities.AudioFile;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyAttempt;
import com.aitutor.backend.entities.VocabularyAttemptWord;
import com.aitutor.backend.entities.VocabularyProgress;
import com.aitutor.backend.entities.VocabularyStudentStats;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.VocabularyAttemptKind;
import com.aitutor.backend.enums.VocabularyAttemptStatus;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.exceptions.ConflictException;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.helpers.AudioFileUrls;
import com.aitutor.backend.repositories.vocabulary.VocabularyAttemptRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyProgressRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyStudentStatsRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyWordRepository;
import com.aitutor.backend.services.audio.AudioFileService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Прохождение словаря учеником: старт или продолжение попытки, ответы по словам с сохранением по ходу,
 * завершение и детальный отчёт. Кнопка «Пройти» — тренировка по сроку (REVIEW): до WORDS_PER_ATTEMPT
 * слов, которые ученик тренирует сейчас (наступившие + весь новый словарь, пока его не начинали).
 * Тексты вопросов и отчётов всегда из строк словаря (миграция 048) — снимков нет. Последний ответ
 * завершает попытку: «Новые слова» проверяются сразу и двигают коробки Leitner (vocabulary_progress)
 * и streak; «Произношение» уходит на проверку учителю (PENDING_REVIEW) — прогресс применится после
 * его отметок. Брошенную попытку можно продолжить: ответы уже сохранены на сервере. Перед первым
 * вписыванием новых слов — этап знакомства (мэтчинг, showMatching): не хранится и на прогресс не
 * влияет, повторение и продолжение вписывания проходят без него.
 */
@Service
@RequiredArgsConstructor
public class VocabularyTrainingService {

    /** Слов за один проход. */
    static final int WORDS_PER_ATTEMPT = 10;

    static final int FIRST_BOX = 1;
    static final int MAX_BOX = 5;
    /** Дней до следующего повторения по коробке (индекс — номер коробки): Box 1 — завтра, Box 5 — через месяц. */
    static final int[] REVIEW_INTERVAL_DAYS = {1, 3, 7, 14, 30};
    /** Лимит записи одного слова, секунд. */
    static final int MAX_RECORDING_SECONDS = 60;

    static final String NOTHING_DUE_MESSAGE = "На сегодня всё. Следующее повторение завтра";

    /** Слов в словаре «Новые слова» — минимум для мэтчинга знакомства: из словаря собираются варианты ответа. */
    static final int MATCHING_MIN_DICTIONARY_WORDS = 8;

    private final VocabularyRepository vocabularyRepository;
    private final VocabularyWordRepository vocabularyWordRepository;
    private final VocabularyProgressRepository vocabularyProgressRepository;
    private final VocabularyAttemptRepository vocabularyAttemptRepository;
    private final VocabularyStudentStatsRepository vocabularyStudentStatsRepository;
    private final AudioFileService audioFileService;

    // ---------- старт и продолжение ----------

    /** Незаконченная попытка отдаётся как есть (с сохранёнными ответами), иначе создаётся новая на наступившие слова. */
    @Transactional
    public VocabularyAttemptSessionResponse startOrResume(Long studentId, Long vocabularyId) {
        Vocabulary vocabulary = findAssignedVocabulary(studentId, vocabularyId);
        Optional<VocabularyAttempt> active = vocabularyAttemptRepository
                .findFirstByStudentIdAndVocabularyIdAndStatusOrderByStartedAtDesc(
                        studentId, vocabularyId, VocabularyAttemptStatus.IN_PROGRESS);
        if (active.isPresent()) {
            return toSession(active.get(), vocabulary);
        }
        return startNew(studentId, vocabulary);
    }

    private VocabularyAttemptSessionResponse startNew(Long studentId, Vocabulary vocabulary) {
        boolean pronunciation = vocabulary.getMode() == VocabularyMode.PRONUNCIATION;
        // «Новым словам» нужен перевод — это вопрос ученику; «Произношению» достаточно слова.
        List<VocabularyWord> due = vocabularyWordRepository.findDueForStudent(studentId, vocabulary.getId(),
                today(), !pronunciation, PageRequest.of(0, WORDS_PER_ATTEMPT));
        if (due.isEmpty()) {
            // Наступивших слов нет — слова уже учились: отдаём последнюю попытку, отчёт по ней откроется сам.
            VocabularyAttempt last = vocabularyAttemptRepository
                    .findFirstByStudentIdAndVocabularyIdOrderByStartedAtDesc(studentId, vocabulary.getId())
                    .orElseThrow(() -> new InvalidRequestException(NOTHING_DUE_MESSAGE));
            return toSession(last, vocabulary);
        }
        // Лок сериализует одновременные старты одного ученика (StrictMode, две вкладки): после ожидания
        // второй запрос видит начатую первым попытку и не создаёт вторую (уникальный индекс — страховка).
        vocabularyAttemptRepository.lockAttemptCreation(vocabulary.getId(), studentId);
        VocabularyAttempt parallelStarted = vocabularyAttemptRepository
                .findFirstByStudentIdAndVocabularyIdAndStatusOrderByStartedAtDesc(
                        studentId, vocabulary.getId(), VocabularyAttemptStatus.IN_PROGRESS)
                .orElse(null);
        if (parallelStarted != null) {
            return toSession(parallelStarted, vocabulary);
        }
        VocabularyAttempt attempt = VocabularyAttempt.builder()
                .studentId(studentId)
                .vocabulary(vocabulary)
                .kind(VocabularyAttemptKind.REVIEW)
                .status(VocabularyAttemptStatus.IN_PROGRESS)
                .startedAt(Instant.now())
                .totalWords(due.size())
                .correctWords(0)
                .build();
        for (int i = 0; i < due.size(); i++) {
            // Ответ ссылается на строку словаря по id: текст всегда читается из словаря (миграция 048).
            VocabularyWord word = due.get(i);
            attempt.getWords().add(VocabularyAttemptWord.builder()
                    .attempt(attempt)
                    .wordId(word.getId())
                    .sortOrder(i + 1)
                    .build());
        }
        return toSession(vocabularyAttemptRepository.save(attempt), vocabulary);
    }

    // ---------- ответы по словам ----------

    /** Печатный ответ («Новые слова»). Проверяется сразу, результат ученик видит на месте. */
    @Transactional
    public VocabularyAnswerResponse submitAnswer(Long studentId, Long attemptId, VocabularyAnswerRequest request) {
        VocabularyAttempt attempt = loadOwnedAttempt(studentId, attemptId, VocabularyAttemptStatus.IN_PROGRESS);
        if (attempt.getVocabulary().getMode() != VocabularyMode.NEW_WORDS) {
            throw new InvalidRequestException("В этом словаре ответ записывается аудио");
        }
        VocabularyAttemptWord word = findWord(attempt, request.getWordId());
        assertNotAnswered(word);
        String expected = findDictionaryWord(attempt.getVocabulary(), word.getWordId()).getWord();
        String answer = request.getAnswer() == null ? "" : request.getAnswer().trim();
        if (answer.isEmpty()) {
            throw new InvalidRequestException("Введите слово");
        }
        word.setStudentAnswer(answer);
        word.setIsCorrect(isCorrectAnswer(expected, answer));
        return finishIfAnswered(attempt, studentId, word);
    }

    /** Ответ записью («Произношение»): запись сохраняется и привязывается к слову; правильность отметит учитель. */
    @Transactional
    public VocabularyAnswerResponse uploadRecording(Long studentId, Long attemptId, Long wordId, MultipartFile recording,
                                                     Integer durationSeconds) {
        VocabularyAttempt attempt = loadOwnedAttempt(studentId, attemptId, VocabularyAttemptStatus.IN_PROGRESS);
        if (attempt.getVocabulary().getMode() != VocabularyMode.PRONUNCIATION) {
            throw new InvalidRequestException("В этом словаре ответ вводится текстом");
        }
        VocabularyAttemptWord word = findWord(attempt, wordId);
        assertNotAnswered(word);
        word.setAudioFile(audioFileService.storeVocabularyAttemptRecording(recording, word.getId(),
                normalizeDuration(durationSeconds), studentId));
        return finishIfAnswered(attempt, studentId, word);
    }

    /**
     * Все слова отвечены — попытка завершается в том же запросе: «Новые слова» проверяются и двигают
     * прогресс, «Произношение» уходит на проверку учителю. answeredWord — слово этого запроса: его
     * верность возвращается ученику сразу (кроме записей — их проверит учитель).
     */
    private VocabularyAnswerResponse finishIfAnswered(VocabularyAttempt attempt, Long studentId,
                                                      VocabularyAttemptWord answeredWord) {
        VocabularyAnswerResponse response = toAnswerResponse(attempt, answeredWord);
        if (attempt.getWords().stream().anyMatch(word -> !word.isAnswered())) {
            return response;
        }
        attempt.setCompletedAt(Instant.now());
        if (attempt.getVocabulary().getMode() == VocabularyMode.PRONUNCIATION) {
            attempt.setStatus(VocabularyAttemptStatus.PENDING_REVIEW);
            attempt.setCorrectWords(0);
        } else {
            attempt.setStatus(VocabularyAttemptStatus.COMPLETED);
            attempt.setCorrectWords((int) attempt.getWords().stream()
                    .filter(word -> Boolean.TRUE.equals(word.getIsCorrect())).count());
            applyReviewProgress(studentId, attempt, today());
        }
        response.setStatus(attempt.getStatus());
        return response;
    }

    /** Текст ответа всегда из строки словаря (снимков больше нет, миграция 048); строки нет — гонка с удалением. */
    private VocabularyWord findDictionaryWord(Vocabulary vocabulary, Long wordId) {
        return vocabulary.getWords().stream()
                .filter(candidate -> candidate.getId().equals(wordId))
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException(
                        "Слово удалено из словаря — обновите тренировку"));
    }

    /**
     * Коробки Leitner по словам завершённой тренировки: верно — коробка +1 (не выше MAX_BOX), срок —
     * интервал новой коробки; ошибка — Box 1, срок завтра. Нового слова (без строки прогресса) считаем
     * Box 1. Затем — streak: занимался вчера или сегодня — растёт, с разрывом — начинается заново.
     * Package-private: тот же прогресс применяется и при проверке «Произношения» учителем.
     */
    void applyReviewProgress(Long studentId, VocabularyAttempt attempt, LocalDate today) {
        List<Long> wordIds = attempt.getWords().stream()
                .map(VocabularyAttemptWord::getWordId)
                .filter(Objects::nonNull)
                .toList();
        Map<Long, VocabularyProgress> progressByWord = new HashMap<>();
        for (VocabularyProgress progress : vocabularyProgressRepository.findByStudentIdAndWordIdIn(studentId, wordIds)) {
            progressByWord.put(progress.getWordId(), progress);
        }
        Instant now = Instant.now();
        for (VocabularyAttemptWord word : attempt.getWords()) {
            if (word.getWordId() == null) {
                continue; // строку словаря удалили — прогресс не трогаем
            }
            VocabularyProgress progress = progressByWord.computeIfAbsent(word.getWordId(), id ->
                    VocabularyProgress.builder()
                            .studentId(studentId).wordId(id).box(FIRST_BOX).correctCount(0).wrongCount(0).build());
            boolean correct = Boolean.TRUE.equals(word.getIsCorrect());
            int box = correct ? Math.min(progress.getBox() + 1, MAX_BOX) : FIRST_BOX;
            progress.setBox(box);
            progress.setNextReviewDate(today.plusDays(REVIEW_INTERVAL_DAYS[box - 1]));
            progress.setCorrectCount(progress.getCorrectCount() + (correct ? 1 : 0));
            progress.setWrongCount(progress.getWrongCount() + (correct ? 0 : 1));
            progress.setLastAnsweredAt(now);
        }
        vocabularyProgressRepository.saveAll(progressByWord.values());
        applyStreak(studentId, attempt.getVocabulary().getId(), today);
    }

    private void applyStreak(Long studentId, Long vocabularyId, LocalDate today) {
        VocabularyStudentStats stats = vocabularyStudentStatsRepository.findByStudentIdAndVocabularyId(studentId, vocabularyId)
                .orElseGet(() -> VocabularyStudentStats.builder()
                        .studentId(studentId).vocabularyId(vocabularyId).streak(0).longestStreak(0).build());
        LocalDate last = stats.getLastReviewDate();
        if (last == null || last.isBefore(today.minusDays(1))) {
            stats.setStreak(1); // с разрывом — начинается заново
        } else if (last.isBefore(today)) {
            stats.setStreak(stats.getStreak() + 1); // вчера — продолжается
        }
        // в тот же день — не меняется
        stats.setLastReviewDate(today);
        stats.setLongestStreak(Math.max(stats.getLongestStreak(), stats.getStreak()));
        vocabularyStudentStatsRepository.save(stats);
    }

    // ---------- отчёт ----------

    /** Детальный отчёт по попытке ученика в любом статусе: итоги известны только у завершённой и проверенной. */
    @Transactional(readOnly = true)
    public VocabularyAttemptReportResponse getReport(Long studentId, Long attemptId) {
        VocabularyAttempt attempt = loadOwnedAttempt(studentId, attemptId, null);
        Vocabulary vocabulary = attempt.getVocabulary();
        boolean finished = attempt.getCompletedAt() != null;
        boolean pendingReview = attempt.getStatus() == VocabularyAttemptStatus.PENDING_REVIEW;
        Integer correctWords = finished && !pendingReview ? attempt.getCorrectWords() : null;
        return VocabularyAttemptReportResponse.builder()
                .id(attempt.getId())
                .status(attempt.getStatus())
                .mode(vocabulary.getMode())
                .startedAt(attempt.getStartedAt())
                .completedAt(attempt.getCompletedAt())
                .durationSeconds(finished
                        ? Duration.between(attempt.getStartedAt(), attempt.getCompletedAt()).getSeconds()
                        : null)
                .totalWords(attempt.getTotalWords())
                .correctWords(correctWords)
                .accuracyPercent(correctWords == null ? null : accuracyPercent(correctWords, attempt.getTotalWords()))
                .vocabularyId(vocabulary.getId())
                .vocabularyTitle(vocabulary.getTitle())
                .courseName(vocabulary.getCourse().getName())
                .lessonTitle(vocabulary.getLesson() != null ? vocabulary.getLesson().getTitle() : null)
                .words(toReportWords(attempt, vocabulary))
                .build();
    }

    /** Тексты строк отчёта — из словаря; строки, удалённые во время тренировки, выпадают (ответы снесены). */
    private List<VocabularyAttemptReportWordResponse> toReportWords(VocabularyAttempt attempt, Vocabulary vocabulary) {
        Map<Long, VocabularyWord> dictionaryById = new HashMap<>();
        for (VocabularyWord word : vocabulary.getWords()) {
            dictionaryById.put(word.getId(), word);
        }
        return attempt.getWords().stream()
                .filter(word -> dictionaryById.containsKey(word.getWordId()))
                .map(word -> toReportWord(word, dictionaryById.get(word.getWordId())))
                .toList();
    }

    /** Доля правильных, %, с округлением до целого. */
    static int accuracyPercent(int correct, int total) {
        return total == 0 ? 0 : (int) Math.round(100.0 * correct / total);
    }

    // ---------- маппинг ----------

    /** Попытка для прохождения: ученику — только вопрос (перевод или слово с транскрипцией), без английского слова у «Новых слов». */
    private VocabularyAttemptSessionResponse toSession(VocabularyAttempt attempt, Vocabulary vocabulary) {
        boolean pronunciation = vocabulary.getMode() == VocabularyMode.PRONUNCIATION;
        boolean showMatching = showMatching(attempt);
        Map<Long, VocabularyWord> dictionaryById = new HashMap<>();
        for (VocabularyWord word : vocabulary.getWords()) {
            dictionaryById.put(word.getId(), word);
        }
        List<VocabularyAttemptWordResponse> words = attempt.getWords().stream()
                .filter(word -> dictionaryById.containsKey(word.getWordId()))
                .map(word -> {
                    VocabularyWord dictionary = dictionaryById.get(word.getWordId());
                    return VocabularyAttemptWordResponse.builder()
                            .id(word.getId())
                            .sortOrder(word.getSortOrder())
                            .prompt(pronunciation ? dictionary.getWord() : dictionary.getTranslation())
                            .transcription(pronunciation ? dictionary.getTranscription() : null)
                            .word(showMatching ? dictionary.getWord() : null)
                            .answer(word.getStudentAnswer())
                            .isCorrect(word.getIsCorrect())
                            .audioUrl(audioUrl(word))
                            .build();
                })
                .toList();
        return VocabularyAttemptSessionResponse.builder()
                .id(attempt.getId())
                .vocabularyId(vocabulary.getId())
                .title(vocabulary.getTitle())
                .mode(vocabulary.getMode())
                .status(attempt.getStatus())
                .startedAt(attempt.getStartedAt())
                .showMatching(showMatching)
                .matchingWords(showMatching ? toMatchingWords(vocabulary) : null)
                .words(words)
                .build();
    }

    /** Варианты мэтчинга — все слова словаря: даже когда в проходе меньше четырёх новых слов. */
    private static List<VocabularyMatchingWordResponse> toMatchingWords(Vocabulary vocabulary) {
        return vocabulary.getWords().stream()
                .map(word -> VocabularyMatchingWordResponse.builder()
                        .id(word.getId())
                        .word(word.getWord())
                        .build())
                .toList();
    }

    /**
     * Этап знакомства перед вписыванием — только у «Новых слов» на незаконченной попытке, когда слова
     * прохода ещё не учились: повторение сразу вписывается (мэтчинг подсказал бы ответы). Ушёл во
     * время вписывания — продолжение тоже без мэтчинга (есть сохранённый ответ). У словаря должно
     * хватать слов на варианты (минимум 8; старые короче — сразу вписывание).
     */
    private boolean showMatching(VocabularyAttempt attempt) {
        if (attempt.getStatus() != VocabularyAttemptStatus.IN_PROGRESS
                || attempt.getVocabulary().getMode() != VocabularyMode.NEW_WORDS) {
            return false;
        }
        if (attempt.getVocabulary().getWords().size() < MATCHING_MIN_DICTIONARY_WORDS) {
            return false;
        }
        if (attempt.getWords().stream().anyMatch(VocabularyAttemptWord::isAnswered)) {
            return false;
        }
        List<Long> wordIds = attempt.getWords().stream()
                .map(VocabularyAttemptWord::getWordId)
                .filter(Objects::nonNull)
                .toList();
        return vocabularyProgressRepository.findByStudentIdAndWordIdIn(attempt.getStudentId(), wordIds).isEmpty();
    }

    private VocabularyAttemptReportWordResponse toReportWord(VocabularyAttemptWord word, VocabularyWord dictionary) {
        return VocabularyAttemptReportWordResponse.builder()
                .sortOrder(word.getSortOrder())
                .word(dictionary.getWord())
                .transcription(dictionary.getTranscription())
                .translation(dictionary.getTranslation())
                .studentAnswer(word.getStudentAnswer())
                .audioUrl(audioUrl(word))
                .isCorrect(word.getIsCorrect())
                .build();
    }

    private static String audioUrl(VocabularyAttemptWord word) {
        AudioFile audioFile = word.getAudioFile();
        return audioFile == null ? null : AudioFileUrls.url(audioFile.getPublicId());
    }

    private VocabularyAnswerResponse toAnswerResponse(VocabularyAttempt attempt, VocabularyAttemptWord answeredWord) {
        // Правильное слово — только при ошибке печатного ответа: у записей верность неизвестна; текст — из словаря.
        String correctWord = Boolean.FALSE.equals(answeredWord.getIsCorrect())
                ? findDictionaryWord(attempt.getVocabulary(), answeredWord.getWordId()).getWord()
                : null;
        return VocabularyAnswerResponse.builder()
                .attemptId(attempt.getId())
                .status(attempt.getStatus())
                .isCorrect(answeredWord.getIsCorrect())
                .correctWord(correctWord)
                .build();
    }

    /** Сравнение без учёта регистра и лишних пробелов; остальное (опечатка, другое слово) — ошибка. */
    private static boolean isCorrectAnswer(String expected, String actual) {
        return normalize(expected).equalsIgnoreCase(normalize(actual));
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }

    /** Длительность записи сообщает браузер: нулевые и отрицательные не сохраняем, сверху — лимит. */
    private static Integer normalizeDuration(Integer durationSeconds) {
        return durationSeconds == null || durationSeconds <= 0 ? null
                : Math.min(durationSeconds, MAX_RECORDING_SECONDS);
    }

    // ---------- доступ и поиск ----------

    /** Словарь, назначенный ученику (чужой и удалённый — как несуществующий). */
    private Vocabulary findAssignedVocabulary(Long studentId, Long vocabularyId) {
        Vocabulary vocabulary = vocabularyRepository.findByIdAndDeletedAtIsNull(vocabularyId)
                .orElseThrow(() -> new ResourceNotFoundException("Словарь не найден: id=" + vocabularyId));
        boolean assigned = vocabulary.getStudents().stream().anyMatch(student -> student.getId().equals(studentId));
        if (!assigned) {
            throw new ResourceNotFoundException("Словарь не найден: id=" + vocabularyId);
        }
        return vocabulary;
    }

    /** Попытка ученика (чужая — как несуществующая); requiredStatus null — любой статус. */
    private VocabularyAttempt loadOwnedAttempt(Long studentId, Long attemptId, VocabularyAttemptStatus requiredStatus) {
        VocabularyAttempt attempt = vocabularyAttemptRepository.findByIdAndStudentId(attemptId, studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Попытка не найдена: id=" + attemptId));
        if (requiredStatus != null && attempt.getStatus() != requiredStatus) {
            throw new ConflictException("Попытка уже завершена, текущий статус: " + attempt.getStatus());
        }
        return attempt;
    }

    private static VocabularyAttemptWord findWord(VocabularyAttempt attempt, Long wordId) {
        return attempt.getWords().stream()
                .filter(word -> Objects.equals(word.getId(), wordId))
                .findFirst()
                .orElseThrow(() -> new InvalidRequestException("Слова нет в этой попытке: id=" + wordId));
    }

    /** К отвеченному слову вернуться нельзя: текст и запись — по одному разу. */
    private static void assertNotAnswered(VocabularyAttemptWord word) {
        if (word.isAnswered()) {
            throw new ConflictException("На это слово уже есть ответ");
        }
    }

    private static LocalDate today() {
        return LocalDate.now();
    }
}
