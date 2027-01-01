package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.student.StudentBriefResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyDetailResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.StudentVocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyWordResponse;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.entities.VocabularyWord;
import com.aitutor.backend.mappers.teacher.TeacherMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Маппинг словаря в DTO. */
@Component
@RequiredArgsConstructor
public class VocabularyMapper {

    private final TeacherMapper teacherMapper;

    /** Ученики словаря везде по алфавиту (список, форма, статистика): имя-фамилия, без неё — логин;
     *  при одинаковых именах — по id, чтобы порядок был детерминированным. */
    public static final Comparator<User> STUDENT_NAME_ORDER = Comparator
            .comparing(VocabularyMapper::studentDisplayName, String.CASE_INSENSITIVE_ORDER)
            .thenComparing(User::getId);

    /** Имя-фамилия ученика — зеркалит studentDisplayName фронта; без имён — логин. */
    public static String studentDisplayName(User user) {
        String first = user.getFirstName() == null ? "" : user.getFirstName();
        String last = user.getLastName() == null ? "" : user.getLastName();
        String full = (first + " " + last).trim();
        return full.isEmpty() ? user.getUserName() : full;
    }

    /** Словарь целиком: строки по порядку, ученики по алфавиту. Вызывать внутри транзакции (ленивые коллекции). */
    public VocabularyDetailResponse toDetail(Vocabulary vocabulary) {
        boolean hasLesson = vocabulary.getLesson() != null;
        List<User> students = new ArrayList<>(vocabulary.getStudents());
        students.sort(STUDENT_NAME_ORDER);
        List<VocabularyWordResponse> words = vocabulary.getWords().stream()
                .map(this::toWord)
                .toList();
        return VocabularyDetailResponse.builder()
                .id(vocabulary.getId())
                .title(vocabulary.getTitle())
                .scope(vocabulary.getScope())
                .mode(vocabulary.getMode())
                .courseId(vocabulary.getCourse().getId())
                .courseName(vocabulary.getCourse().getName())
                .lessonId(hasLesson ? vocabulary.getLesson().getId() : null)
                .lessonTitle(hasLesson ? vocabulary.getLesson().getTitle() : null)
                .createdById(vocabulary.getCreatedBy().getId())
                .students(teacherMapper.toStudentBriefResponseList(students))
                .words(words)
                .build();
    }

    /**
     * Строка списка: курс и урок — из словаря, счётчики и ученики — из агрегатов сервиса.
     * assignedStudents — назначенные ученики запрашивающего учителя (для админа — все),
     * в колонке списка они выводятся списком через запятую, по алфавиту. pendingReviewStudentIds —
     * из них те, чьи попытки «Произношения» ждут проверки (признак кнопки проверки в строке).
     */
    public VocabularyListItemResponse toListItem(Vocabulary vocabulary, long wordCount, List<User> assignedStudents,
                                                 List<Long> pendingReviewStudentIds) {
        boolean hasLesson = vocabulary.getLesson() != null;
        List<User> students = new ArrayList<>(assignedStudents);
        students.sort(STUDENT_NAME_ORDER);
        return VocabularyListItemResponse.builder()
                .id(vocabulary.getId())
                .title(vocabulary.getTitle())
                .scope(vocabulary.getScope())
                .mode(vocabulary.getMode())
                .courseId(vocabulary.getCourse().getId())
                .courseName(vocabulary.getCourse().getName())
                .lessonId(hasLesson ? vocabulary.getLesson().getId() : null)
                .lessonTitle(hasLesson ? vocabulary.getLesson().getTitle() : null)
                .createdById(vocabulary.getCreatedBy().getId())
                .wordCount(wordCount)
                .students(teacherMapper.toStudentBriefResponseList(students))
                .pendingReviewStudentIds(pendingReviewStudentIds)
                .build();
    }

    /** Строка списка ученика: то же место (курс и урок), число слов, streak и состояние кнопки «Пройти» — без автора и других учеников. */
    public StudentVocabularyListItemResponse toStudentListItem(Vocabulary vocabulary, long wordCount, int streak,
                                                               long dueWordsCount, Long activeAttemptId) {
        boolean hasLesson = vocabulary.getLesson() != null;
        return StudentVocabularyListItemResponse.builder()
                .id(vocabulary.getId())
                .title(vocabulary.getTitle())
                .scope(vocabulary.getScope())
                .courseId(vocabulary.getCourse().getId())
                .courseName(vocabulary.getCourse().getName())
                .lessonId(hasLesson ? vocabulary.getLesson().getId() : null)
                .lessonTitle(hasLesson ? vocabulary.getLesson().getTitle() : null)
                .wordCount(wordCount)
                .streak(streak)
                .dueWordsCount(dueWordsCount)
                .activeAttemptId(activeAttemptId)
                .build();
    }

    private VocabularyWordResponse toWord(VocabularyWord word) {
        return VocabularyWordResponse.builder()
                .id(word.getId())
                .word(word.getWord())
                .transcription(word.getTranscription())
                .translation(word.getTranslation())
                .sortOrder(word.getSortOrder())
                .build();
    }
}
