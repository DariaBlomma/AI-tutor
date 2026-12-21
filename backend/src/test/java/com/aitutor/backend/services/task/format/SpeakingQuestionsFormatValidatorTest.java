package com.aitutor.backend.services.task.format;

import com.aitutor.backend.dto.task.TaskItemRequest;
import com.aitutor.backend.entities.ExamMechanic;
import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Устная часть, диалог-расспрос (layout=speaking_questions): ровно N вопросов без эталона
 * (prompt, correctAnswer/data пустые), tasks.context не используется.
 */
class SpeakingQuestionsFormatValidatorTest {

    private static final String RULES =
            "{\"layout\":\"speaking_questions\",\"items\":{\"count\":4},\"answer\":{\"type\":\"none\"}}";

    private final SpeakingQuestionsFormatValidator validator =
            new SpeakingQuestionsFormatValidator(JsonMapper.builder().build());

    @Test
    void fourPromptsOnly_isValid() {
        assertThatCode(() -> validator.validate(mechanic(RULES), null, questions(4)))
                .doesNotThrowAnyException();
    }

    @Test
    void wrongCount_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), null, questions(2)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("ожидается 4");
    }

    @Test
    void context_isRejected() {
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), "{\"type\":\"TEXT\"}", questions(4)))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("tasks.context не используется");
    }

    @Test
    void emptyPrompt_isRejected() {
        List<TaskItemRequest> items = List.of(question("1"), question(null), question("3"), question("4"));
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), null, items))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("prompt");
    }

    @Test
    void correctAnswer_isRejected() {
        List<TaskItemRequest> items = List.of(
                question("1"), question("2"),
                TaskItemRequest.builder().prompt("3").correctAnswer("пара").build(),
                question("4"));
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), null, items))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("correctAnswer");
    }

    @Test
    void data_isRejected() {
        List<TaskItemRequest> items = List.of(question("1"), question("2"), question("3"),
                TaskItemRequest.builder().prompt("4").data("{\"x\":1}").build());
        assertThatThrownBy(() -> validator.validate(mechanic(RULES), null, items))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("data");
    }

    @Test
    void blankCorrectAnswerAndData_treatedAsAbsent() {
        List<TaskItemRequest> items = List.of(
                question("1"), question("2"), question("3"),
                TaskItemRequest.builder().prompt("4").correctAnswer("  ").data("").build());
        assertThatCode(() -> validator.validate(mechanic(RULES), null, items))
                .doesNotThrowAnyException();
    }

    private static List<TaskItemRequest> questions(int count) {
        return java.util.stream.IntStream.rangeClosed(1, count)
                .mapToObj(i -> question(String.valueOf(i)))
                .toList();
    }

    private static TaskItemRequest question(String prompt) {
        return TaskItemRequest.builder().prompt(prompt).build();
    }

    private static ExamMechanic mechanic(String formatRules) {
        return ExamMechanic.builder()
                .mechanicKey("EGE_SPEAKING_QUESTIONS")
                .formatRules(formatRules)
                .build();
    }
}
