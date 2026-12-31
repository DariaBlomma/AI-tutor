package com.aitutor.backend.mappers;

import com.aitutor.backend.dto.vocabulary.VocabularyListItemResponse;
import com.aitutor.backend.dto.vocabulary.VocabularyResponse;
import com.aitutor.backend.entities.User;
import com.aitutor.backend.entities.Vocabulary;
import com.aitutor.backend.enums.VocabularyScope;
import com.aitutor.backend.mappers.teacher.TeacherMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;

/** Маппинг словаря в DTO. */
@Component
@RequiredArgsConstructor
public class VocabularyMapper {

    private final TeacherMapper teacherMapper;

    public VocabularyResponse toResponse(Vocabulary vocabulary) {
        return VocabularyResponse.builder()
                .id(vocabulary.getId())
                .mode(vocabulary.getMode())
                .title(vocabulary.getTitle())
                .build();
    }

    /**
     * Строка списка: курс и урок — из словаря, счётчики — из агрегатов сервиса.
     * assignedStudents — назначенные ученики запрашивающего учителя (для админа — все);
     * у индивидуального словаря первый из них и есть его единственный ученик.
     */
    public VocabularyListItemResponse toListItem(Vocabulary vocabulary, long wordCount, List<User> assignedStudents) {
        boolean hasLesson = vocabulary.getLesson() != null;
        VocabularyListItemResponse.VocabularyListItemResponseBuilder item = VocabularyListItemResponse.builder()
                .id(vocabulary.getId())
                .title(vocabulary.getTitle())
                .scope(vocabulary.getScope())
                .courseId(vocabulary.getCourse().getId())
                .courseName(vocabulary.getCourse().getName())
                .lessonId(hasLesson ? vocabulary.getLesson().getId() : null)
                .lessonTitle(hasLesson ? vocabulary.getLesson().getTitle() : null)
                .wordCount(wordCount)
                .studentCount(assignedStudents.size());
        if (vocabulary.getScope() == VocabularyScope.INDIVIDUAL && !assignedStudents.isEmpty()) {
            item.student(teacherMapper.toStudentBriefResponse(assignedStudents.get(0)));
        }
        return item.build();
    }
}
