package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyDetailResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularySaveRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyWordRequest;
import com.aitutor.backend.entities.Course;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.course.CourseRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyAssignedStudent;
import com.aitutor.backend.security.SecurityUtils;
import com.aitutor.backend.services.access.StudentAccessService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Словари: список учителя с фильтрами, создание, чтение и обновление.
 * Общие (SHARED) словари видны всем учителям, индивидуальные (INDIVIDUAL) — только автору;
 * админ видит всё. Править может автор (админ — любой). Счётчик учеников списка и ученик
 * индивидуального словаря считаются только по ученикам запрашивающего учителя (админу — все).
 */
@Service
@RequiredArgsConstructor
public class VocabularyService {

    private static final DateTimeFormatter TITLE_DATE = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    private final LessonRepository lessonRepository;
    private final CourseRepository courseRepository;
    private final VocabularyRepository vocabularyRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentAccessService studentAccessService;
    private final VocabularyMapper vocabularyMapper;

    // ---------- список ----------

    /**
     * Список словарей с фильтрами (все опциональны): scope — общий/индивидуальный,
     * courseId, studentId — назначенные ученику (ученик должен быть своим).
     */
    @Transactional(readOnly = true)
    public List<VocabularyListItemResponse> list(Long teacherId, VocabularyScope scope,
                                                 Long courseId, Long studentId) {
        if (studentId != null) {
            studentAccessService.assertTeacherOwnsStudent(teacherId, studentId);
        }
        boolean isAdmin = SecurityUtils.isAdmin();

        Specification<Vocabulary> spec = VocabularySpecifications.notDeleted()
                .and(VocabularySpecifications.visibleTo(teacherId, isAdmin))
                .and(VocabularySpecifications.hasScope(scope))
                .and(VocabularySpecifications.inCourse(courseId))
                .and(VocabularySpecifications.assignedToStudent(studentId))
                .and(VocabularySpecifications.fetchCourseAndLesson());
        List<Vocabulary> vocabularies = vocabularyRepository.findAll(spec, VocabularySpecifications.LIST_ORDER);
        if (vocabularies.isEmpty()) {
            return List.of();
        }

        List<Long> vocabularyIds = vocabularies.stream().map(Vocabulary::getId).toList();
        Map<Long, Long> wordCounts =
                VocabularyAggregates.wordCountsById(vocabularyRepository.countWordsByVocabularyIds(vocabularyIds));

        // Свои ученики (админ — все): назначение чужих учеников в счётчик не попадает.
        List<Long> studentIds = (isAdmin ? studentProfileRepository.findAll()
                : studentProfileRepository.findByTeacherId(teacherId)).stream()
                .map(profile -> profile.getUser().getId())
                .toList();
        Map<Long, List<User>> studentsByVocabulary = studentIds.isEmpty() ? Map.of()
                : vocabularyRepository.findAssignedStudents(vocabularyIds, studentIds).stream()
                        .collect(Collectors.groupingBy(VocabularyAssignedStudent::getVocabularyId,
                                Collectors.mapping(VocabularyAssignedStudent::getStudent, Collectors.toList())));

        return vocabularies.stream()
                .map(vocabulary -> vocabularyMapper.toListItem(vocabulary,
                        wordCounts.getOrDefault(vocabulary.getId(), 0L),
                        studentsByVocabulary.getOrDefault(vocabulary.getId(), List.of())))
                .toList();
    }

    // ---------- чтение ----------

    /** Словарь целиком (форма редактирования). Чужой индивидуальный словарь — как несуществующий. */
    @Transactional(readOnly = true)
    public VocabularyDetailResponse getDetail(Long vocabularyId, Long userId) {
        return vocabularyMapper.toDetail(findVisible(vocabularyId, userId));
    }

    // ---------- создание и обновление ----------

    /** Создание словаря: полная форма или короткая форма на странице урока (пустое название — автотитул). */
    @Transactional
    public VocabularyDetailResponse create(VocabularySaveRequest request, Long authorId) {
        User author = userRepository.findActiveById(authorId)
                .orElseThrow(() -> new ResourceNotFoundException("Пользователь не найден: id=" + authorId));
        Vocabulary vocabulary = new Vocabulary();
        vocabulary.setCreatedBy(author);
        apply(vocabulary, request, authorId);
        return vocabularyMapper.toDetail(vocabularyRepository.save(vocabulary));
    }

    /** Обновление словаря: все поля и строки заменяются телом запроса; правит автор, админ — любой. */
    @Transactional
    public VocabularyDetailResponse update(Long vocabularyId, VocabularySaveRequest request, Long userId) {
        Vocabulary vocabulary = findVisible(vocabularyId, userId);
        if (!SecurityUtils.isAdmin() && !vocabulary.getCreatedBy().getId().equals(userId)) {
            throw new AccessDeniedException("Словарь создан другим учителем");
        }
        apply(vocabulary, request, userId);
        return vocabularyMapper.toDetail(vocabularyRepository.save(vocabulary));
    }

    // ---------- удаление ----------

    /**
     * Физическое удаление словаря: у учителя — только свой индивидуальный, админ — любой (и общий).
     * Каскад БД сносит строки слов, попытки с ответами, прогресс и streak учеников — вместе со
     * словарём пропадает весь прогресс по нему.
     */
    @Transactional
    public void delete(Long vocabularyId, Long userId) {
        Vocabulary vocabulary = findVisible(vocabularyId, userId);
        if (!SecurityUtils.isAdmin() && vocabulary.getScope() != VocabularyScope.INDIVIDUAL) {
            throw new AccessDeniedException("Удалять можно только индивидуальные словари");
        }
        vocabularyRepository.delete(vocabulary);
    }

    /**
     * Массовое удаление индивидуальных словарей ученика: учитель — только свои, админ — все.
     * Удаляется физически, вместе с прогрессом, попытками и статистикой. Возвращает число словарей.
     */
    @Transactional
    public int deleteForStudent(Long studentId, Long userId) {
        studentAccessService.assertTeacherOwnsStudent(userId, studentId);
        Specification<Vocabulary> spec = VocabularySpecifications.notDeleted()
                .and(VocabularySpecifications.hasScope(VocabularyScope.INDIVIDUAL))
                .and(VocabularySpecifications.assignedToStudent(studentId));
        if (!SecurityUtils.isAdmin()) {
            spec = spec.and(VocabularySpecifications.createdBy(userId));
        }
        return deleteBySpec(spec);
    }

    /** Массовое удаление всех словарей курса (и общих, и индивидуальных) — только админ. */
    @Transactional
    public int deleteForCourse(Long courseId) {
        if (!SecurityUtils.isAdmin()) {
            throw new AccessDeniedException("Словари курса удаляет только админ");
        }
        return deleteBySpec(VocabularySpecifications.notDeleted().and(VocabularySpecifications.inCourse(courseId)));
    }

    /** Физическое удаление выбранных словарей одним запросом (каскад БД — прогресс и статистика тоже). */
    private int deleteBySpec(Specification<Vocabulary> spec) {
        List<Long> ids = vocabularyRepository.findAll(spec).stream().map(Vocabulary::getId).toList();
        if (ids.isEmpty()) {
            return 0;
        }
        return vocabularyRepository.deleteAllByIds(ids);
    }

    /**
     * Словарь без удалённых, видимый запрашивающему: общий — любому, индивидуальный — автору (админ — все).
     * Пакетный: страница статистики проверяет видимость тем же правилом.
     */
    Vocabulary findVisible(Long vocabularyId, Long userId) {
        Vocabulary vocabulary = vocabularyRepository.findByIdAndDeletedAtIsNull(vocabularyId)
                .orElseThrow(() -> new ResourceNotFoundException("Словарь не найден: id=" + vocabularyId));
        boolean visible = SecurityUtils.isAdmin()
                || vocabulary.getScope() == VocabularyScope.SHARED
                || vocabulary.getCreatedBy().getId().equals(userId);
        if (!visible) {
            throw new ResourceNotFoundException("Словарь не найден: id=" + vocabularyId);
        }
        return vocabulary;
    }

    /** Заполнить словарь телом запроса: проверки курса/урока; назначение заменяется целиком, строки — с сохранением неизменённых. */
    private void apply(Vocabulary vocabulary, VocabularySaveRequest request, Long userId) {
        ResolvedPlace place = resolvePlace(request);
        List<User> students = resolveStudents(request, userId, place.course());

        vocabulary.setCourse(place.course());
        vocabulary.setLesson(place.lesson());
        vocabulary.setScope(request.getScope());
        vocabulary.setMode(request.getMode());
        vocabulary.setTitle(resolveTitle(request));

        vocabulary.getStudents().clear();
        vocabulary.getStudents().addAll(students);

        applyWords(vocabulary, request.getWords());
    }

    /**
     * Строки слов заменяются телом запроса, но неизменённые строки сохраняются: у совпадающих
     * по всем трём полям остаются те же записи (и их id) — на них ссылается прогресс учеников
     * (vocabulary_progress), поэтому пересоздание строк стёрло бы его при любом сохранении.
     * Изменённая или новая строка — новая запись; пропавшая из запроса удаляется вместе с прогрессом.
     */
    private static void applyWords(Vocabulary vocabulary, List<VocabularyWordRequest> rows) {
        Map<String, VocabularyWord> unmatched = new HashMap<>();
        for (VocabularyWord existing : vocabulary.getWords()) {
            unmatched.putIfAbsent(contentKey(existing.getWord(), existing.getTranscription(), existing.getTranslation()),
                    existing);
        }
        List<VocabularyWord> words = new ArrayList<>(rows.size());
        for (int i = 0; i < rows.size(); i++) {
            VocabularyWordRequest row = rows.get(i);
            String word = row.getWord().trim();
            String transcription = row.getTranscription().trim();
            String translation = row.getTranslation().trim();
            // Повтор той же строки в запросе — отдельная запись: одна entity не может лежать в коллекции дважды.
            VocabularyWord target = unmatched.remove(contentKey(word, transcription, translation));
            if (target == null) {
                target = VocabularyWord.builder().vocabulary(vocabulary).build();
            }
            target.setWord(word);
            target.setTranscription(transcription);
            target.setTranslation(translation);
            target.setSortOrder(i + 1);
            words.add(target);
        }
        vocabulary.getWords().clear();
        vocabulary.getWords().addAll(words);
    }

    /** Ключ строки — тройка «слово / транскрипция / перевод»; у старых строк полей может не быть, null = пусто. */
    private static String contentKey(String word, String transcription, String translation) {
        return normalized(word) + '\n' + normalized(transcription) + '\n' + normalized(translation);
    }

    private static String normalized(String value) {
        return value == null ? "" : value.trim();
    }

    /**
     * Курс и урок: урок опционален; если он передан, курс берётся из него (короткая форма урока
     * передаёт только урок), а переданный курс обязан с ним совпадать. Без урока курс обязателен.
     */
    private ResolvedPlace resolvePlace(VocabularySaveRequest request) {
        Lesson lesson = null;
        if (request.getLessonId() != null) {
            lesson = lessonRepository.findByIdAndDeletedAtIsNull(request.getLessonId())
                    .orElseThrow(() -> new ResourceNotFoundException("Урок не найден"));
            if (request.getCourseId() != null && !request.getCourseId().equals(lesson.getCourse().getId())) {
                throw new InvalidRequestException("Урок не из выбранного курса");
            }
        }
        Long courseId = lesson != null ? lesson.getCourse().getId() : request.getCourseId();
        if (courseId == null) {
            throw new InvalidRequestException("Выберите курс");
        }
        Course course = courseRepository.findByIdAndDeletedAtIsNull(courseId)
                .orElseThrow(() -> new ResourceNotFoundException("Курс не найден"));
        return new ResolvedPlace(course, lesson);
    }

    /** Ученики — свои, активные и состоящие в курсе словаря; индивидуальному нужен ровно один, общему — сколько угодно. */
    private List<User> resolveStudents(VocabularySaveRequest request, Long userId, Course course) {
        List<Long> studentIds = request.getStudentIds() == null ? List.of()
                : request.getStudentIds().stream().distinct().toList();
        if (request.getScope() == VocabularyScope.INDIVIDUAL && studentIds.size() != 1) {
            throw new InvalidRequestException("Индивидуальный словарь назначается ровно одному ученику");
        }
        List<User> students = new ArrayList<>();
        for (Long studentId : studentIds) {
            studentAccessService.assertTeacherOwnsStudent(userId, studentId);
            User student = userRepository.findActiveById(studentId)
                    .filter(user -> user.getRole() == UserRole.STUDENT)
                    .orElseThrow(() -> new InvalidRequestException(
                            "Ученик не найден или удалён: id=" + studentId));
            // Назначить словарь можно только ученику, состоящему в курсе словаря (course_students).
            boolean inCourse = course.getStudents().stream()
                    .anyMatch(candidate -> candidate.getId().equals(studentId));
            if (!inCourse) {
                throw new InvalidRequestException("Ученик не состоит в курсе словаря: id=" + studentId);
            }
            students.add(student);
        }
        return students;
    }

    /** Название из формы; пустое — автотитул по виду («New words | дд.ММ.гггг»), без названия урока. */
    private static String resolveTitle(VocabularySaveRequest request) {
        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            return request.getTitle().trim();
        }
        String name = request.getMode() == VocabularyMode.NEW_WORDS ? "New words" : "Pronunciation";
        return name + " | " + LocalDate.now().format(TITLE_DATE);
    }

    private record ResolvedPlace(Course course, Lesson lesson) {
    }
}
