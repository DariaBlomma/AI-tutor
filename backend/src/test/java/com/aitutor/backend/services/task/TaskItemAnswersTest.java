package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.StudentWorkItemProgress;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.enums.ItemType;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Подсчёт верных пар/ответов для баллов экзамена: единица сравнения — пара/ответ,
 * «лишние» утверждения matching (без эталона) парой не считаются.
 */
class TaskItemAnswersTest {

    private final TaskItemAnswers answers = new TaskItemAnswers(JsonMapper.builder().build());

    @Test
    void matching_countsOnlyPairedStatements() {
        // 3 утверждения: два с эталоном, одно «лишнее» (без пары в ключе ответа).
        TaskItem first = matchingItem("{\"text\":\"...\",\"correctAnswer\":\"A\"}");
        TaskItem second = matchingItem("{\"text\":\"...\",\"correctAnswer\":\"C\"}");
        TaskItem extra = matchingItem("{\"text\":\"...\"}");

        List<StudentWorkItemProgress> progresses = List.of(
                progress(first, "a"),   // верно (регистр не важен)
                progress(second, "B"),  // неверно
                progress(extra, null)); // «лишнее» без ответа — верно, но парой не считается

        assertThat(answers.countCorrectAnswers(progresses)).isEqualTo(1);
    }

    @Test
    void matching_extraStatementAnswered_isNotAPair() {
        TaskItem extra = matchingItem("{\"text\":\"...\"}");
        assertThat(answers.countCorrectAnswers(List.of(progress(extra, "A")))).isEqualTo(0);
    }

    @Test
    void gapFill_countsMatchingFinalAnswers() {
        TaskItem correct = TaskItem.builder().itemType(ItemType.GAP_FILL).correctAnswer("went").build();
        TaskItem wrong = TaskItem.builder().itemType(ItemType.GAP_FILL).correctAnswer("gone").build();

        assertThat(answers.countCorrectAnswers(List.of(progress(correct, "went"), progress(wrong, "go"))))
                .isEqualTo(1);
    }

    private static TaskItem matchingItem(String data) {
        return TaskItem.builder().itemType(ItemType.MATCHING).data(data).build();
    }

    private static StudentWorkItemProgress progress(TaskItem item, String studentAnswer) {
        return StudentWorkItemProgress.builder().taskItem(item).studentAnswer(studentAnswer).build();
    }
}
