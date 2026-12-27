package com.aitutor.backend.services.vocabulary;

import com.aitutor.backend.dto.vocabulary.VocabularyCreateRequest;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.entities.Lesson;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.enums.UserRole;
import com.aitutor.backend.enums.VocabularyKind;
import com.aitutor.backend.exceptions.InvalidRequestException;
import com.aitutor.backend.exceptions.ResourceNotFoundException;
import com.aitutor.backend.mappers.VocabularyMapper;
import com.aitutor.backend.repositories.StudentProfileRepository;
import com.aitutor.backend.repositories.UserRepository;
import com.aitutor.backend.repositories.lesson.LessonRepository;
import com.aitutor.backend.repositories.vocabulary.VocabularyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Словарики (прототип): создание двух словарей за одно сохранение учителя —
 * «Новые слова» и «Произношение» (отдельные словари, без сопоставления строк).
 * Просмотр словарей и прогресс по словам — на следующем этапе.
 */
@Service
@RequiredArgsConstructor
public class VocabularyService {

    private static final DateTimeFormatter TITLE_DATE = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    private final LessonRepository lessonRepository;
    private final VocabularyRepository vocabularyRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final VocabularyMapper vocabularyMapper;

    /**
     * Одно сохранение — до двух словариков (kind NEW_WORDS / PRONUNCIATION) с автотитулом.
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
        assertTeacherOwnsStudent(teacherId, request.getStudentId());
        User student = userRepository.findActiveById(request.getStudentId())
                .filter(user -> user.getRole() == UserRole.STUDENT)
                .orElseThrow(() -> new InvalidRequestException(
                        "Ученик не найден или удалён: id=" + request.getStudentId()));

        String datePart = LocalDate.now().format(TITLE_DATE);
        List<Vocabulary> created = new ArrayList<>();
        if (!newWords.isEmpty()) {
            created.add(buildVocabulary(lesson, student, teacherId,
                    VocabularyKind.NEW_WORDS, lesson.getTitle() + ". New words | " + datePart, newWords));
        }
        if (!pronunciations.isEmpty()) {
            created.add(buildVocabulary(lesson, student, teacherId,
                    VocabularyKind.PRONUNCIATION, lesson.getTitle() + ". Pronunciation | " + datePart, pronunciations));
        }

        return created.stream().map(vocabularyMapper::toResponse).toList();
    }

    private Vocabulary buildVocabulary(Lesson lesson, User student, Long teacherId,
                                       VocabularyKind kind, String title, List<String> words) {
        Vocabulary vocabulary = Vocabulary.builder()
                .lesson(lesson)
                .student(student)
                .kind(kind)
                .title(title)
                .createdBy(lesson.getCourse().getTeacher())
                .build();
        List<VocabularyWord> entries = new ArrayList<>();
        for (int i = 0; i < words.size(); i++) {
            entries.add(VocabularyWord.builder()
                    .vocabulary(vocabulary)
                    .content(words.get(i))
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
        if (!lesson.getCourse().getTeacher().getId().equals(teacherId)) {
            throw new AccessDeniedException("Урок принадлежит другому учителю");
        }
    }

    /** Жёсткая привязка ученик ↔ один учитель (как при назначении заданий). */
    private void assertTeacherOwnsStudent(Long teacherId, Long studentId) {
        boolean owns = studentProfileRepository.findByTeacherId(teacherId).stream()
                .anyMatch(profile -> profile.getUser().getId().equals(studentId));
        if (!owns) {
            throw new AccessDeniedException("Ученик не привязан к этому учителю: id=" + studentId);
        }
    }
}
