package com.aitutor.backend.services.task;

import com.aitutor.backend.entities.Task;
import com.aitutor.backend.entities.TaskItem;
import com.aitutor.backend.enums.TaskMechanic;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Превью банка заданий для устных механик: «Диалог-расспрос» — вопросы-пункты;
 * «Интервью» — вопросы интервьюера из расшифровки записи (реплики «Interviewer: …»,
 * приветственная заставка без «?» в превью не попадает).
 */
class TaskPreviewBuilderTest {

    private final TaskPreviewBuilder builder = new TaskPreviewBuilder(JsonMapper.builder().build());

    @Test
    void interview_previewShowsInterviewerQuestions() {
        String context = """
                {"type":"AUDIO","audioUrl":"/audio/files/abc","transcript":"<p>Interviewer: Hello everybody! It’s Teenagers Round the World Channel. Please answer five questions. So, let’s get started.</p><p>Interviewer: Is your family big or small? Are you the only child?</p><p>Student: _________________________</p><p>Interviewer: Who do you feel closest to in your family and why?</p><p>Student: _________________________</p>"}
                """;
        String preview = builder.build(interviewTask(), List.of(), context);
        assertThat(preview).isEqualTo(
                "1. Is your family big or small? Are you the only child?\n2. Who do you feel closest to in your family and why?");
    }

    @Test
    void interview_takesFirstThreeQuestions() {
        String context = """
                {"type":"AUDIO","audioUrl":"/audio/files/abc","transcript":"<p>Interviewer: Intro without question.</p><p>Interviewer: Question one?</p><p>Interviewer: Question two?</p><p>Interviewer: Question three?</p><p>Interviewer: Question four?</p>"}
                """;
        String preview = builder.build(interviewTask(), List.of(), context);
        assertThat(preview).isEqualTo(
                "1. Question one?\n2. Question two?\n3. Question three?");
    }

    @Test
    void interview_decodesEntities_andStripsTags() {
        String context = """
                {"type":"AUDIO","audioUrl":"/audio/files/abc","transcript":"<p>Interviewer: Tom &amp; Jerry — who wins &lt;or draws&gt;?</p>"}
                """;
        String preview = builder.build(interviewTask(), List.of(), context);
        assertThat(preview).isEqualTo("1. Tom & Jerry — who wins <or draws>?");
    }

    @Test
    void interview_longQuestion_truncated() {
        String question = "a".repeat(130) + "?";
        String context = "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\",\"transcript\":\"<p>Interviewer: "
                + question + "</p>\"}";
        String preview = builder.build(interviewTask(), List.of(), context);
        assertThat(preview).isEqualTo("1. " + "a".repeat(120) + "…");
    }

    @Test
    void interview_plainTextTranscript_withLineBreaks() {
        String context = """
                {"type":"AUDIO","audioUrl":"/audio/files/abc","transcript":"Interviewer: Question one?\\nInterviewer: Question two?"}
                """;
        String preview = builder.build(interviewTask(), List.of(), context);
        assertThat(preview).isEqualTo("1. Question one?\n2. Question two?");
    }

    @Test
    void interview_withoutTranscript_previewNull() {
        assertThat(builder.build(interviewTask(), List.of(),
                "{\"type\":\"AUDIO\",\"audioUrl\":\"/audio/files/abc\"}")).isNull();
        assertThat(builder.build(interviewTask(), List.of(), null)).isNull();
    }

    @Test
    void speakingQuestions_previewFromItemPrompts() {
        Task task = Task.builder().mechanic(TaskMechanic.SPEAKING_QUESTIONS).build();
        List<TaskItem> items = List.of(
                TaskItem.builder().prompt("average price for one night").position(0).build(),
                TaskItem.builder().prompt("location").position(1).build());
        assertThat(builder.build(task, items, null)).isEqualTo("1. average price for one night\n2. location");
    }

    @Test
    void gapFill_wordBankAppendedAfterItems() {
        Task task = Task.builder().mechanic(TaskMechanic.GAP_FILL).build();
        List<TaskItem> items = List.of(
                TaskItem.builder().prompt("I ___ to school").position(0).build());
        String context = "{\"type\":\"TEXT\",\"wordBank\":[\"go\",\"went\",\"gone\"]}";
        assertThat(builder.build(task, items, context))
                .isEqualTo("1. I ___ to school\n2. Слова: go, went, gone");
    }

    @Test
    void gapFill_withoutWordBank_previewFromItemsOnly() {
        Task task = Task.builder().mechanic(TaskMechanic.GAP_FILL).build();
        List<TaskItem> items = List.of(
                TaskItem.builder().prompt("I ___ to school").position(0).build());
        assertThat(builder.build(task, items, "{\"type\":\"TEXT\"}"))
                .isEqualTo("1. I ___ to school");
        assertThat(builder.build(task, items, null)).isEqualTo("1. I ___ to school");
    }

    private static Task interviewTask() {
        return Task.builder().mechanic(TaskMechanic.SPEAKING_INTERVIEW).build();
    }
}
