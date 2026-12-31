package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyCreateRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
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
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyAssignedStudent;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository.VocabularyWordCount;
import com.aitutor.backend.security.SecurityUtils;
import com.aitutor.backend.services.access.StudentAccessService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Словари: список учителя с фильтрами и создание словариков со страницы урока.
 * Общие (SHARED) словари видны всем учителям, индивидуальные (INDIVIDUAL) — только автору;
 * админ видит всё. Счётчик учеников и ученик индивидуального словаря считаются только
 * по ученикам запрашивающего учителя (админу — все).
 */
@Service
@RequiredArgsConstructor
public class VocabularyService {

    private static final DateTimeFormatter TITLE_DATE = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    /** Новые внизу: по дате создания, id — детерминированный второй ключ. */
    private static final Sort LIST_ORDER = Sort.by(Sort.Direction.ASC, "createdAt", "id");

    private final LessonRepository lessonRepository;
    private final VocabularyRepository vocabularyRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StudentAccessService studentAccessService;
    private final VocabularyMapper vocabularyMapper;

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
        List<Vocabulary> vocabularies = vocabularyRepository.findAll(spec, LIST_ORDER);
        if (vocabularies.isEmpty()) {
            return List.of();
        }

        List<Long> vocabularyIds = vocabularies.stream().map(Vocabulary::getId).toList();
        Map<Long, Long> wordCounts = vocabularyRepository.countWordsByVocabularyIds(vocabularyIds).stream()
                .collect(Collectors.toMap(VocabularyWordCount::getVocabularyId, VocabularyWordCount::getWordCount));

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

    /**
     * Сохранение словарика со страницы урока: до двух записей за одно сохранение
     * (mode NEW_WORDS / PRONUNCIATION) с автотитулом «New words | дд.ММ.гггг» — без названия
     * урока: курс и урок видны чипами в списке. Каждый — индивидуальный словарь
     * выбранного ученика: курс и урок берутся из страницы, без транскрипции и перевода
     * (форма урока их не собирает).
     * Пустой блок не сохраняется; если оба пусты — ошибка (фронт блокирует кнопку заранее).
     */
    @Transactional
    public List<VocabularyResponse> create(VocabularyCreateRequest request, Long teacherId) {
        List<String> newWords = clean(request.getNewWords());
        List<String> pronunciations = clean(request.getPronunciations());
        if (newWords.isEmpty() && pronunciations.isEmpty()) {
            throw new InvalidRequestException("Заполните хотя бы один блок словарика");
        }

        Lesson lesson = lessonRepository.findByIdAndDeletedAtIsNull(request.getLessonId())
                .orElseThrow(() -> new ResourceNotFoundException("Урок не найден"));
        assertTeacherOwnsLesson(lesson, teacherId);
        studentAccessService.assertTeacherOwnsStudent(teacherId, request.getStudentId());
        User student = userRepository.findActiveById(request.getStudentId())
                .filter(user -> user.getRole() == UserRole.STUDENT)
                .orElseThrow(() -> new InvalidRequestException(
                        "Ученик не найден или удалён: id=" + request.getStudentId()));

        String datePart = LocalDate.now().format(TITLE_DATE);
        List<Vocabulary> created = new ArrayList<>();
        if (!newWords.isEmpty()) {
            created.add(buildLessonVocabulary(lesson, student, VocabularyMode.NEW_WORDS,
                    "New words | " + datePart, newWords));
        }
        if (!pronunciations.isEmpty()) {
            created.add(buildLessonVocabulary(lesson, student, VocabularyMode.PRONUNCIATION,
                    "Pronunciation | " + datePart, pronunciations));
        }

        return created.stream().map(vocabularyMapper::toResponse).toList();
    }

    private Vocabulary buildLessonVocabulary(Lesson lesson, User student, VocabularyMode mode,
                                             String title, List<String> words) {
        Vocabulary vocabulary = Vocabulary.builder()
                .course(lesson.getCourse())
                .lesson(lesson)
                .mode(mode)
                .scope(VocabularyScope.INDIVIDUAL)
                .title(title)
                .createdBy(lesson.getCourse().getTeacher())
                .build();
        vocabulary.getStudents().add(student);
        List<VocabularyWord> entries = new ArrayList<>();
        for (int i = 0; i < words.size(); i++) {
            entries.add(VocabularyWord.builder()
                    .vocabulary(vocabulary)
                    .word(words.get(i))
                    .sortOrder(i + 1)
                    .build());
        }
        vocabulary.getWords().addAll(entries);
        return vocabularyRepository.save(vocabulary);
    }

    /** Убрать окружающие пробелы; пустых строк быть не должно (валидация DTO + clean). */
    private List<String> clean(List<String> values) {
        if (values == null) {
            return List.of();
        }
        return values.stream()
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    /** Урок создаётся учителем в своём курсе — проверяем владельца курса. */
    private void assertTeacherOwnsLesson(Lesson lesson, Long teacherId) {
        if (!lesson.getCourse().getTeacher().getId().equals(teacherId) && !SecurityUtils.isAdmin()) {
            throw new AccessDeniedException("Урок принадлежит другому учителю");
        }
    }
}
