package com.aitutor.backend.services.lesson.content;

import com.aitutor.backend.exceptions.InvalidRequestException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Валидация контента урока: корень { version, sections }, дискриминатор type у секций,
 * маркеры gap-текста, правило «лексический gap требует банк слов перед собой»,
 * полная сетка таблицы времён, ссылки на задания/теорию возвращает сервису.
 */
class LessonContentValidatorTest {

    private final LessonContentValidator validator = new LessonContentValidator(JsonMapper.builder().build());

    @Test
    void validDocument_allSectionTypes_passes() {
        String content = """
                {
                  "version": 1,
                  "sections": [
                    {"type": "WARM_UP", "questions": [{"question": "Do you celebrate New Year?", "followUp": "Why?"}]},
                    {"type": "WORD_BANK", "instruction": "Study the words", "isPinned": true,
                     "entries": [{"word": "holiday", "transcription": "/ˈhɒlədeɪ/", "translation": "праздник"}]},
                    {"type": "VOCAB_MATCHING", "instruction": "Match", "situations": [{"label": "Situation 1", "text": "t", "question": "q"}],
                     "answers": ["holiday"]},
                    {"type": "GAP_TEXT", "textInstruction": "Fill the gaps", "bankInstruction": "Use the bank",
                     "paragraphs": ["People {[g1]} gifts and {[g2|use the bank]}."],
                     "gaps": [{"id": "g1", "kind": "VERB", "answers": ["give"]},
                              {"id": "g2", "kind": "BANK", "answers": ["exchange", "swap"]}]},
                    {"type": "ILLUSTRATION", "imageUrl": "/image/files/abc", "caption": "New Year table"},
                    {"type": "AUDIO", "audioUrl": "/audio/files/xyz", "transcript": ["First paragraph.", "Second."]},
                    {"type": "TRUE_FALSE", "instruction": "Drag statements",
                     "statements": [{"id": "s1", "text": "People stay up late."}],
                     "answers": {"s1": {"isTrue": true}}},
                    {"type": "OPEN_QUESTIONS", "questions": [{"question": "What is your favourite holiday?"}]},
                    {"type": "SPEAKING_TASK", "instruction": "Speak about holidays",
                     "steps": [{"label": "Step 1", "text": "Describe your family holiday.", "hintWords": ["tradition", "gifts"]}]},
                    {"type": "THEORY", "grammarTypeIds": [1], "items": [{"theoryId": 3}]},
                    {"type": "TENSES_TABLE", "sentences": [{"id": "t1", "text": "She <b>writes</b> letters.", "emphasis": "writes"}],
                     "cells": [
                       {"axis": "PAST", "aspect": "SIMPLE", "droppable": false, "highlighted": false},
                       {"axis": "PAST", "aspect": "CONTINUOUS", "droppable": false, "highlighted": false},
                       {"axis": "PAST", "aspect": "PERFECT", "droppable": false, "highlighted": false},
                       {"axis": "PAST", "aspect": "PERFECT_CONTINUOUS", "droppable": false, "highlighted": false},
                       {"axis": "PRESENT", "aspect": "SIMPLE", "droppable": true, "highlighted": true},
                       {"axis": "PRESENT", "aspect": "CONTINUOUS", "droppable": true, "highlighted": false},
                       {"axis": "PRESENT", "aspect": "PERFECT", "droppable": true, "highlighted": false},
                       {"axis": "PRESENT", "aspect": "PERFECT_CONTINUOUS", "droppable": true, "highlighted": false},
                       {"axis": "FUTURE", "aspect": "SIMPLE", "droppable": true, "highlighted": false},
                       {"axis": "FUTURE", "aspect": "CONTINUOUS", "droppable": true, "highlighted": false},
                       {"axis": "FUTURE", "aspect": "PERFECT", "droppable": true, "highlighted": false},
                       {"axis": "FUTURE", "aspect": "PERFECT_CONTINUOUS", "droppable": true, "highlighted": false}
                     ],
                     "answers": {"t1": {"axis": "PRESENT", "aspect": "SIMPLE"}}},
                    {"type": "TASKS", "taskIds": [41, 87]}
                  ]
                }
                """;

        LessonContentValidator.LessonContentReferences references = validator.validate(content);

        assertThat(references.taskIds()).containsExactly(41L, 87L);
        assertThat(references.theoryIds()).containsExactly(3L);
    }

    @Test
    void emptySections_passes() {
        assertThatCode(() -> validator.validate("{\"version\":1,\"sections\":[]}"))
                .doesNotThrowAnyException();
    }

    @Test
    void wrongVersion_throws() {
        assertThatThrownBy(() -> validator.validate("{\"version\":2,\"sections\":[]}"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("version");
    }

    @Test
    void unknownSectionType_throws() {
        assertThatThrownBy(() -> validator.validate("{\"version\":1,\"sections\":[{\"type\":\"MYSTERY\"}]}"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("неизвестен");
    }

    @Test
    void unknownFieldInSection_throws() {
        assertThatThrownBy(() -> validator.validate(
                "{\"version\":1,\"sections\":[{\"type\":\"WARM_UP\",\"questions\":[],\"hacker\":1}]}"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("hacker");
    }

    @Test
    void lexicalGapWithoutPrecedingWordBank_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"GAP_TEXT","textInstruction":"Fill",
                   "paragraphs":["They {[g1]} gifts."],
                   "gaps":[{"id":"g1","kind":"BANK","answers":["exchange"]}]}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("WORD_BANK");
    }

    @Test
    void lexicalGapAfterWordBank_passes() {
        String content = """
                {"version":1,"sections":[
                  {"type":"WORD_BANK","instruction":"Study","entries":[{"word":"exchange"}]},
                  {"type":"GAP_TEXT","textInstruction":"Fill",
                   "paragraphs":["They {[g1]} gifts."],
                   "gaps":[{"id":"g1","kind":"BANK","answers":["exchange"]}]}
                ]}
                """;
        assertThatCode(() -> validator.validate(content)).doesNotThrowAnyException();
    }

    @Test
    void gapMarkerNotInGaps_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"GAP_TEXT","textInstruction":"Fill",
                   "paragraphs":["They {[missing]} gifts."],
                   "gaps":[{"id":"g1","kind":"VERB","answers":["give"]}]}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("missing");
    }

    @Test
    void unusedGap_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"GAP_TEXT","textInstruction":"Fill",
                   "paragraphs":["Plain text without gaps."],
                   "gaps":[{"id":"g1","kind":"VERB","answers":["give"]}]}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("g1");
    }

    @Test
    void duplicateGapId_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"GAP_TEXT","textInstruction":"Fill",
                   "paragraphs":["They {[g1]} gifts."],
                   "gaps":[{"id":"g1","kind":"VERB","answers":["give"]},
                           {"id":"g1","kind":"VERB","answers":["give"]}]}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("дублирующийся id пропуска");
    }

    @Test
    void trueFalseAnswersMismatch_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"TRUE_FALSE","instruction":"Drag",
                   "statements":[{"id":"s1","text":"A"},{"id":"s2","text":"B"}],
                   "answers":{"s1":{"isTrue":true}}}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("по ответу на каждое утверждение");
    }

    @Test
    void trueFalseUnknownStatementId_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"TRUE_FALSE","instruction":"Drag",
                   "statements":[{"id":"s1","text":"A"}],
                   "answers":{"s9":{"isTrue":true}}}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("s9");
    }

    @Test
    void trueFalseMissingIsTrue_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"TRUE_FALSE","instruction":"Drag",
                   "statements":[{"id":"s1","text":"A"}],
                   "answers":{"s1":{}}}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("isTrue");
    }

    @Test
    void vocabMatchingAnswersCountMismatch_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"VOCAB_MATCHING","instruction":"Match",
                   "situations":[{"label":"S1","text":"t","question":"q"}],
                   "answers":["a1","a2"]}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("по ответу на каждую ситуацию");
    }

    @Test
    void tensesTableIncompleteGrid_throws() {
        String content = """
                {"version":1,"sections":[
                  {"type":"TENSES_TABLE",
                   "sentences":[{"id":"t1","text":"She writes."}],
                   "cells":[{"axis":"PRESENT","aspect":"SIMPLE","droppable":true}],
                   "answers":{"t1":{"axis":"PRESENT","aspect":"SIMPLE"}}}
                ]}
                """;
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("12 ячеек");
    }

    @Test
    void tensesTableNoDroppableCell_throws() {
        String content = tensesTableWithCells("\"droppable\":false");
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("droppable");
    }

    @Test
    void tensesTableAnswerOnNonDroppableCell_throws() {
        // PRESENT/SIMPLE — не drop-таргет (но подсвечен как подсказка), ответ на него запрещён
        String content = tensesTableWithCells("\"droppable\":false, \"highlighted\": true");
        assertThatThrownBy(() -> validator.validate(content))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("не принимает ответы");
    }

    private String tensesTableWithCells(String cellFlags) {
        return tensesTableWithCells(cellFlags, null, "PRESENT", "SIMPLE");
    }

    private String tensesTableWithCells(String presentFlags, String otherFlags, String answerAxis, String answerAspect) {
        String presentCell = "{\"axis\":\"PRESENT\",\"aspect\":\"SIMPLE\"," + presentFlags + "}";
        String restCells = "";
        String[][] rest = {
                {"PAST", "SIMPLE"}, {"PAST", "CONTINUOUS"}, {"PAST", "PERFECT"}, {"PAST", "PERFECT_CONTINUOUS"},
                {"PRESENT", "CONTINUOUS"}, {"PRESENT", "PERFECT"}, {"PRESENT", "PERFECT_CONTINUOUS"},
                {"FUTURE", "SIMPLE"}, {"FUTURE", "CONTINUOUS"}, {"FUTURE", "PERFECT"}, {"FUTURE", "PERFECT_CONTINUOUS"}
        };
        for (int i = 0; i < rest.length; i++) {
            String flags = otherFlags != null ? otherFlags : "\"droppable\":true";
            restCells += "{\"axis\":\"" + rest[i][0] + "\",\"aspect\":\"" + rest[i][1] + "\"," + flags + "}";
            if (i < rest.length - 1) {
                restCells += ",";
            }
        }
        return "{\"version\":1,\"sections\":[{\"type\":\"TENSES_TABLE\","
                + "\"sentences\":[{\"id\":\"t1\",\"text\":\"She writes.\"}],"
                + "\"cells\":[" + presentCell + "," + restCells + "],"
                + "\"answers\":{\"t1\":{\"axis\":\"" + answerAxis + "\",\"aspect\":\"" + answerAspect + "\"}}}]}";
    }

    @Test
    void tasksSectionDuplicateIds_throws() {
        assertThatThrownBy(() -> validator.validate(
                "{\"version\":1,\"sections\":[{\"type\":\"TASKS\",\"taskIds\":[5,5]}]}"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("повторяющиеся id");
    }

    @Test
    void malformedJson_throws() {
        assertThatThrownBy(() -> validator.validate("{not json"))
                .isInstanceOf(InvalidRequestException.class)
                .hasMessageContaining("некорректный JSON");
    }
}
