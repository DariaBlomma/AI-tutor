package com.aitutor.backend.services.lesson.content;

import com.aitutor.backend.exceptions.InvalidRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Валидирует контент урока (lessons.content) — JSON-документ секций конструктора:
 * { version: 1, sections: [...] }. Секции различаются дискриминатором type;
 * порядок секций значим (word bank действует на следующий за ним gap-текст).
 * Ссылки на банк заданий и блоки теории проверяет LessonService (возврат из validate).
 * Полное описание формата — в README (backend/README.md, раздел «Формат контента урока»).
 */
@Component
@RequiredArgsConstructor
public class LessonContentValidator {

    private static final int CONTENT_VERSION = 1;
    private static final int MAX_SECTIONS = 60;
    private static final int MAX_ANSWER_LENGTH = 200; // как в заданиях: колонка correct_answer VARCHAR(200)

    /** Маркер пропуска в абзаце gap-текста: {[gapId]} или {[gapId|подсказка]}. */
    private static final Pattern GAP_MARKER = Pattern.compile("\\{\\[([^\\]}]+)\\]}");

    private static final Set<String> TENSE_AXES = Set.of("PAST", "PRESENT", "FUTURE");
    private static final Set<String> TENSE_ASPECTS = Set.of("SIMPLE", "CONTINUOUS", "PERFECT", "PERFECT_CONTINUOUS");

    private final ObjectMapper objectMapper;

    /** Ссылки из контента, существование которых проверяет сервис (задания банка, блоки теории). */
    public record LessonContentReferences(List<Long> taskIds, List<Long> theoryIds) {
    }

    /** Проверяет документ контента урока целиком и возвращает внешние ссылки из него. */
    public LessonContentReferences validate(String contentJson) {
        JsonNode root = parse(contentJson);
        requireObject(root, "content урока");
        checkKnownFields(root, "Контент урока", "version", "sections");

        JsonNode version = root.get("version");
        if (version == null || !version.isInt() || version.asInt() != CONTENT_VERSION) {
            throw new InvalidRequestException("content.version должен быть " + CONTENT_VERSION);
        }
        JsonNode sections = root.get("sections");
        if (sections == null || !sections.isArray()) {
            throw new InvalidRequestException("content.sections — массив секций урока");
        }
        if (sections.size() > MAX_SECTIONS) {
            throw new InvalidRequestException("Слишком много секций урока: максимум " + MAX_SECTIONS);
        }

        boolean seenWordBank = false; // банк слов действует на gap-тексты, идущие после него
        List<Long> taskIds = new ArrayList<>();
        List<Long> theoryIds = new ArrayList<>();

        for (int i = 0; i < sections.size(); i++) {
            JsonNode section = sections.get(i);
            String location = "content.sections[" + i + "]";
            requireObject(section, location);
            String type = textOrNull(section, "type");
            if (type == null) {
                throw new InvalidRequestException(location + ".type обязателен");
            }
            // title — необязательная подпись секции во всех типах
            optionalNonEmptyString(section, "title", location + ".title");

            switch (type) {
                case "WARM_UP", "OPEN_QUESTIONS" -> validateQuestionsSection(section, location);
                case "WORD_BANK" -> {
                    validateWordBankSection(section, location);
                    seenWordBank = true;
                }
                case "VOCAB_MATCHING" -> validateVocabMatchingSection(section, location);
                case "GAP_TEXT" -> validateGapTextSection(section, location, seenWordBank);
                case "ILLUSTRATION" -> validateIllustrationSection(section, location);
                case "AUDIO" -> validateAudioSection(section, location);
                case "TRUE_FALSE" -> validateTrueFalseSection(section, location);
                case "SPEAKING_TASK" -> validateSpeakingTaskSection(section, location);
                case "THEORY" -> theoryIds.addAll(validateTheorySection(section, location));
                case "TENSES_TABLE" -> validateTensesTableSection(section, location);
                case "TASKS" -> taskIds.addAll(validateTasksSection(section, location));
                default -> throw new InvalidRequestException(
                        location + ".type неизвестен: \"" + type + "\". Допустимо: WARM_UP, WORD_BANK, VOCAB_MATCHING, "
                                + "GAP_TEXT, ILLUSTRATION, AUDIO, TRUE_FALSE, OPEN_QUESTIONS, SPEAKING_TASK, "
                                + "THEORY, TENSES_TABLE, TASKS");
            }
        }
        return new LessonContentReferences(taskIds, theoryIds);
    }

    // ---- WARM_UP / OPEN_QUESTIONS ---------------------------------------

    private void validateQuestionsSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "questions");
        JsonNode questions = section.get("questions");
        if (questions == null || !questions.isArray() || questions.isEmpty()) {
            throw new InvalidRequestException(location + ".questions — непустой массив вопросов");
        }
        for (int i = 0; i < questions.size(); i++) {
            JsonNode question = questions.get(i);
            String qLocation = location + ".questions[" + i + "]";
            requireObject(question, qLocation);
            checkKnownFields(question, typeOf(location) + ".question", "question", "followUp");
            requireNonEmptyString(question, "question", qLocation + ".question");
            optionalNonEmptyString(question, "followUp", qLocation + ".followUp");
        }
    }

    // ---- WORD_BANK -------------------------------------------------------

    private void validateWordBankSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "instruction", "entries", "isPinned");
        requireNonEmptyString(section, "instruction", location + ".instruction");
        JsonNode entries = section.get("entries");
        if (entries == null || !entries.isArray() || entries.isEmpty()) {
            throw new InvalidRequestException(location + ".entries — непустой массив записей банка");
        }
        for (int i = 0; i < entries.size(); i++) {
            JsonNode entry = entries.get(i);
            String eLocation = location + ".entries[" + i + "]";
            requireObject(entry, eLocation);
            checkKnownFields(entry, typeOf(location) + ".entry", "word", "transcription", "translation");
            requireNonEmptyString(entry, "word", eLocation + ".word");
            optionalNonEmptyString(entry, "transcription", eLocation + ".transcription");
            optionalNonEmptyString(entry, "translation", eLocation + ".translation");
        }
        if (section.has("isPinned") && !section.get("isPinned").isBoolean()) {
            throw new InvalidRequestException(location + ".isPinned должен быть булевым");
        }
    }

    // ---- VOCAB_MATCHING (Concept Check) ----------------------------------

    private void validateVocabMatchingSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "instruction", "situations", "answers");
        requireNonEmptyString(section, "instruction", location + ".instruction");
        JsonNode situations = section.get("situations");
        if (situations == null || !situations.isArray() || situations.isEmpty()) {
            throw new InvalidRequestException(location + ".situations — непустой массив ситуаций");
        }
        for (int i = 0; i < situations.size(); i++) {
            JsonNode situation = situations.get(i);
            String sLocation = location + ".situations[" + i + "]";
            requireObject(situation, sLocation);
            checkKnownFields(situation, typeOf(location) + ".situation", "label", "text", "question");
            requireNonEmptyString(situation, "label", sLocation + ".label");
            requireNonEmptyString(situation, "text", sLocation + ".text");
            requireNonEmptyString(situation, "question", sLocation + ".question");
        }
        JsonNode answers = section.get("answers");
        if (answers == null || !answers.isArray() || answers.isEmpty()) {
            throw new InvalidRequestException(location + ".answers — непустой массив ответов (ключ для учителя)");
        }
        if (answers.size() != situations.size()) {
            throw new InvalidRequestException(location + ".answers — по ответу на каждую ситуацию: ожидалось "
                    + situations.size() + ", получено " + answers.size());
        }
        answers.forEach(a -> requireTextNode(a, "элемент " + location + ".answers"));
    }

    // ---- GAP_TEXT --------------------------------------------------------

    private void validateGapTextSection(JsonNode section, String location, boolean hasWordBankBefore) {
        checkKnownFields(section, typeOf(location), "type", "title", "textInstruction", "bankInstruction", "paragraphs", "gaps");
        requireNonEmptyString(section, "textInstruction", location + ".textInstruction");
        optionalNonEmptyString(section, "bankInstruction", location + ".bankInstruction");
        JsonNode paragraphs = section.get("paragraphs");
        if (paragraphs == null || !paragraphs.isArray() || paragraphs.isEmpty()) {
            throw new InvalidRequestException(location + ".paragraphs — непустой массив абзацев");
        }
        paragraphs.forEach(p -> requireNonEmptyTextNode(p, "элемент " + location + ".paragraphs"));

        JsonNode gaps = section.get("gaps");
        if (gaps == null || !gaps.isArray() || gaps.isEmpty()) {
            throw new InvalidRequestException(location + ".gaps — непустой массив пропусков");
        }
        Set<String> gapIds = new HashSet<>();
        boolean hasLexicalGap = false;
        for (int i = 0; i < gaps.size(); i++) {
            JsonNode gap = gaps.get(i);
            String gLocation = location + ".gaps[" + i + "]";
            requireObject(gap, gLocation);
            checkKnownFields(gap, typeOf(location) + ".gap", "id", "kind", "answers");
            String id = textOrNull(gap, "id");
            if (id == null || id.isBlank()) {
                throw new InvalidRequestException(gLocation + ".id обязателен");
            }
            if (!gapIds.add(id.strip())) {
                throw new InvalidRequestException(location + ": дублирующийся id пропуска \"" + id + "\"");
            }
            String kind = textOrNull(gap, "kind");
            if (kind == null || (!kind.equals("VERB") && !kind.equals("BANK"))) {
                throw new InvalidRequestException(gLocation + ".kind должен быть VERB или BANK, получено: " + kind);
            }
            if (kind.equals("BANK")) {
                hasLexicalGap = true;
            }
            JsonNode answers = gap.get("answers");
            if (answers == null || !answers.isArray() || answers.isEmpty()) {
                throw new InvalidRequestException(gLocation + ".answers — непустой массив допустимых ответов");
            }
            answers.forEach(a -> {
                requireTextNode(a, "элемент " + gLocation + ".answers");
                if (a.asText().length() > MAX_ANSWER_LENGTH) {
                    throw new InvalidRequestException(gLocation + ".answers — ответ длиннее " + MAX_ANSWER_LENGTH + " символов");
                }
            });
        }

        // Лексический пропуск (BANK) подсказывает слова из банка слов: банк должен идти перед текстом.
        if (hasLexicalGap && !hasWordBankBefore) {
            throw new InvalidRequestException(location + ": перед текстом с лексическими пропусками (BANK) нужна секция WORD_BANK");
        }

        // Каждый маркер в абзацах ссылается на пропуск, и каждый пропуск использован.
        Set<String> markerIds = new LinkedHashSet<>();
        for (int i = 0; i < paragraphs.size(); i++) {
            Matcher matcher = GAP_MARKER.matcher(paragraphs.get(i).asText());
            while (matcher.find()) {
                String markerId = matcher.group(1).split("\\|", 2)[0].strip();
                if (markerId.isEmpty()) {
                    throw new InvalidRequestException(location + ".paragraphs[" + i + "]: пустой id в маркере пропуска");
                }
                markerIds.add(markerId);
            }
        }
        for (String markerId : markerIds) {
            if (!gapIds.contains(markerId)) {
                throw new InvalidRequestException(location + ": маркер \"" + markerId + "\" не описан в gaps");
            }
        }
        for (String gapId : gapIds) {
            if (!markerIds.contains(gapId)) {
                throw new InvalidRequestException(location + ": пропуск \"" + gapId + "\" не использован в тексте");
            }
        }
    }

    // ---- ILLUSTRATION ----------------------------------------------------

    private void validateIllustrationSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "imageUrl", "caption");
        requireNonEmptyString(section, "imageUrl", location + ".imageUrl");
        optionalNonEmptyString(section, "caption", location + ".caption");
    }

    // ---- AUDIO -----------------------------------------------------------

    private void validateAudioSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "audioUrl", "transcript");
        requireNonEmptyString(section, "audioUrl", location + ".audioUrl");
        if (section.has("transcript")) {
            JsonNode transcript = section.get("transcript");
            if (!transcript.isArray()) {
                throw new InvalidRequestException(location + ".transcript должен быть массивом абзацев");
            }
            transcript.forEach(p -> requireNonEmptyTextNode(p, "элемент " + location + ".transcript"));
        }
    }

    // ---- TRUE_FALSE ------------------------------------------------------

    private void validateTrueFalseSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "instruction", "statements", "answers");
        requireNonEmptyString(section, "instruction", location + ".instruction");
        JsonNode statements = section.get("statements");
        if (statements == null || !statements.isArray() || statements.isEmpty()) {
            throw new InvalidRequestException(location + ".statements — непустой массив утверждений");
        }
        Set<String> statementIds = new HashSet<>();
        for (int i = 0; i < statements.size(); i++) {
            JsonNode statement = statements.get(i);
            String sLocation = location + ".statements[" + i + "]";
            requireObject(statement, sLocation);
            checkKnownFields(statement, typeOf(location) + ".statement", "id", "text");
            String id = textOrNull(statement, "id");
            if (id == null || id.isBlank()) {
                throw new InvalidRequestException(sLocation + ".id обязателен");
            }
            if (!statementIds.add(id.strip())) {
                throw new InvalidRequestException(location + ": дублирующийся id утверждения \"" + id + "\"");
            }
            requireNonEmptyString(statement, "text", sLocation + ".text");
        }
        JsonNode answers = section.get("answers");
        if (answers == null || !answers.isObject()) {
            throw new InvalidRequestException(location + ".answers — объект «id утверждения → { isTrue }»");
        }
        if (answers.size() != statements.size()) {
            throw new InvalidRequestException(location + ".answers — по ответу на каждое утверждение: ожидалось "
                    + statements.size() + ", получено " + answers.size());
        }
        answers.properties().forEach(entry -> {
            String key = entry.getKey();
            if (!statementIds.contains(key.strip())) {
                throw new InvalidRequestException(location + ".answers: неизвестный id утверждения \"" + key + "\"");
            }
            JsonNode answer = entry.getValue();
            if (!answer.isObject() || !answer.has("isTrue") || !answer.get("isTrue").isBoolean()) {
                throw new InvalidRequestException(location + ".answers[\"" + key + "\"] — объект { isTrue: true|false }");
            }
        });
    }

    // ---- SPEAKING_TASK ---------------------------------------------------

    private void validateSpeakingTaskSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "instruction", "steps");
        requireNonEmptyString(section, "instruction", location + ".instruction");
        JsonNode steps = section.get("steps");
        if (steps == null || !steps.isArray() || steps.isEmpty()) {
            throw new InvalidRequestException(location + ".steps — непустой массив шагов");
        }
        for (int i = 0; i < steps.size(); i++) {
            JsonNode step = steps.get(i);
            String sLocation = location + ".steps[" + i + "]";
            requireObject(step, sLocation);
            checkKnownFields(step, typeOf(location) + ".step", "label", "text", "hintWords");
            requireNonEmptyString(step, "label", sLocation + ".label");
            requireNonEmptyString(step, "text", sLocation + ".text");
            if (step.has("hintWords")) {
                JsonNode hintWords = step.get("hintWords");
                if (!hintWords.isArray()) {
                    throw new InvalidRequestException(sLocation + ".hintWords должен быть массивом строк");
                }
                hintWords.forEach(w -> requireTextNode(w, "элемент " + sLocation + ".hintWords"));
            }
        }
    }

    // ---- THEORY ----------------------------------------------------------

    /**
     * Секция теории: грамматический тип + выбор блоков библиотеки картинками (можно несколько).
     * Каждый элемент — снимок блока (theoryId + theoryText + theoryImageUrl), дописываемый
     * сервисом при сохранении. Возвращает id блоков для проверки существования в сервисе.
     */
    private List<Long> validateTheorySection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "grammarTypeId", "items");
        JsonNode grammarTypeId = section.get("grammarTypeId");
        if (grammarTypeId == null || !grammarTypeId.isInt() || grammarTypeId.asInt() <= 0) {
            throw new InvalidRequestException(location + ".grammarTypeId — положительный id грамматического типа");
        }
        JsonNode items = section.get("items");
        if (items == null || !items.isArray() || items.isEmpty()) {
            throw new InvalidRequestException(location + ".items — выберите хотя бы один блок теории");
        }
        List<Long> theoryIds = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            JsonNode item = items.get(i);
            String iLocation = location + ".items[" + i + "]";
            requireObject(item, iLocation);
            // Элемент — либо статическая тема фронта (staticTopicId, рендерит код, снимок не нужен),
            // либо блок библиотеки (theoryId + снимок theoryText/theoryImageUrl, дописываемый сервисом).
            checkKnownFields(item, typeOf(location) + ".theoryItem", "theoryId", "theoryText", "theoryImages", "staticTopicId");
            String staticTopicId = textOrNull(item, "staticTopicId");
            if (staticTopicId != null && !staticTopicId.isBlank()) {
                optionalNonEmptyString(item, "staticTopicId", iLocation + ".staticTopicId");
                continue;
            }
            JsonNode theoryId = item.get("theoryId");
            if (theoryId == null || !theoryId.isInt() || theoryId.asInt() <= 0) {
                throw new InvalidRequestException(iLocation + ".theoryId — положительный id блока теории");
            }
            // theoryText/theoryImages — снимок блока (картинки — массив URL), дописанный сервисом.
            optionalNonEmptyString(item, "theoryText", iLocation + ".theoryText");
            if (item.has("theoryImages")) {
                JsonNode images = item.get("theoryImages");
                if (!images.isArray() || images.isEmpty()) {
                    throw new InvalidRequestException(iLocation + ".theoryImages — непустой массив URL картинок");
                }
                images.forEach(image -> requireTextNode(image, "элемент " + iLocation + ".theoryImages"));
            }
            theoryIds.add((long) theoryId.asInt());
        }
        if (theoryIds.stream().distinct().count() != theoryIds.size()) {
            throw new InvalidRequestException(location + ".items — дублирующийся блок теории");
        }
        return theoryIds;
    }

    // ---- TENSES_TABLE ----------------------------------------------------

    private void validateTensesTableSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "instruction", "cells", "sentences", "answers");
        optionalNonEmptyString(section, "instruction", location + ".instruction");

        JsonNode cells = section.get("cells");
        if (cells == null || !cells.isArray()) {
            throw new InvalidRequestException(location + ".cells — массив ячеек фиксированной сетки (12 ячеек)");
        }
        Set<String> cellKeys = new HashSet<>();
        for (int i = 0; i < cells.size(); i++) {
            JsonNode cell = cells.get(i);
            String cLocation = location + ".cells[" + i + "]";
            requireObject(cell, cLocation);
            checkKnownFields(cell, typeOf(location) + ".cell", "axis", "aspect", "droppable", "highlighted");
            String axis = textOrNull(cell, "axis");
            String aspect = textOrNull(cell, "aspect");
            if (axis == null || !TENSE_AXES.contains(axis)) {
                throw new InvalidRequestException(cLocation + ".axis должен быть PAST, PRESENT или FUTURE");
            }
            if (aspect == null || !TENSE_ASPECTS.contains(aspect)) {
                throw new InvalidRequestException(cLocation + ".aspect должен быть SIMPLE, CONTINUOUS, PERFECT или PERFECT_CONTINUOUS");
            }
            if (!cellKeys.add(axis + "/" + aspect)) {
                throw new InvalidRequestException(location + ": дублирующаяся ячейка " + axis + "/" + aspect);
            }
            if (cell.has("droppable") && !cell.get("droppable").isBoolean()) {
                throw new InvalidRequestException(cLocation + ".droppable должен быть булевым");
            }
            if (cell.has("highlighted") && !cell.get("highlighted").isBoolean()) {
                throw new InvalidRequestException(cLocation + ".highlighted должен быть булевым");
            }
        }
        if (cellKeys.size() != TENSE_AXES.size() * TENSE_ASPECTS.size()) {
            throw new InvalidRequestException(location + ".cells — полная сетка: ровно 12 ячеек (все оси и аспекты), получено "
                    + cellKeys.size());
        }
        boolean hasDroppable = false;
        for (int i = 0; i < cells.size(); i++) {
            JsonNode cell = cells.get(i);
            if (cell.has("droppable") && cell.get("droppable").asBoolean()) {
                hasDroppable = true;
                break;
            }
        }
        if (!hasDroppable) {
            throw new InvalidRequestException(location + ".cells — хотя бы одна ячейка должна принимать ответы (droppable)");
        }

        JsonNode sentences = section.get("sentences");
        if (sentences == null || !sentences.isArray() || sentences.isEmpty()) {
            throw new InvalidRequestException(location + ".sentences — непустой массив предложений");
        }
        Set<String> sentenceIds = new HashSet<>();
        for (int i = 0; i < sentences.size(); i++) {
            JsonNode sentence = sentences.get(i);
            String sLocation = location + ".sentences[" + i + "]";
            requireObject(sentence, sLocation);
            checkKnownFields(sentence, typeOf(location) + ".sentence", "id", "text", "emphasis");
            String id = textOrNull(sentence, "id");
            if (id == null || id.isBlank()) {
                throw new InvalidRequestException(sLocation + ".id обязателен");
            }
            if (!sentenceIds.add(id.strip())) {
                throw new InvalidRequestException(location + ": дублирующийся id предложения \"" + id + "\"");
            }
            requireNonEmptyString(sentence, "text", sLocation + ".text");
            optionalNonEmptyString(sentence, "emphasis", sLocation + ".emphasis");
        }

        JsonNode answers = section.get("answers");
        if (answers == null || !answers.isObject() || answers.isEmpty()) {
            throw new InvalidRequestException(location + ".answers — объект «id предложения → { axis, aspect }»");
        }
        if (answers.size() != sentences.size()) {
            throw new InvalidRequestException(location + ".answers — по ответу на каждое предложение: ожидалось "
                    + sentences.size() + ", получено " + answers.size());
        }
        answers.properties().forEach(entry -> {
            String key = entry.getKey();
            if (!sentenceIds.contains(key.strip())) {
                throw new InvalidRequestException(location + ".answers: неизвестный id предложения \"" + key + "\"");
            }
            JsonNode answer = entry.getValue();
            if (!answer.isObject()) {
                throw new InvalidRequestException(location + ".answers[\"" + key + "\"] — объект { axis, aspect }");
            }
            String axis = textOrNull(answer, "axis");
            String aspect = textOrNull(answer, "aspect");
            if (axis == null || aspect == null || !cellKeys.contains(axis + "/" + aspect)) {
                throw new InvalidRequestException(location + ".answers[\"" + key
                        + "\"] — ответ должен ссылаться на ячейку сетки");
            }
            if (!isCellDroppable(cells, axis, aspect)) {
                throw new InvalidRequestException(location + ".answers[\"" + key
                        + "\"] — ячейка " + axis + "/" + aspect + " не принимает ответы (droppable выключен)");
            }
        });
    }

    private boolean isCellDroppable(JsonNode cells, String axis, String aspect) {
        for (int i = 0; i < cells.size(); i++) {
            JsonNode cell = cells.get(i);
            if (axis.equals(textOrNull(cell, "axis")) && aspect.equals(textOrNull(cell, "aspect"))) {
                return cell.has("droppable") && cell.get("droppable").asBoolean();
            }
        }
        return false;
    }

    // ---- TASKS -----------------------------------------------------------

    private List<Long> validateTasksSection(JsonNode section, String location) {
        checkKnownFields(section, typeOf(location), "type", "title", "taskIds");
        JsonNode taskIds = section.get("taskIds");
        if (taskIds == null || !taskIds.isArray() || taskIds.isEmpty()) {
            throw new InvalidRequestException(location + ".taskIds — непустой массив id заданий банка");
        }
        List<Long> ids = new ArrayList<>();
        for (int i = 0; i < taskIds.size(); i++) {
            JsonNode taskId = taskIds.get(i);
            if (!taskId.isInt() || taskId.asInt() <= 0) {
                throw new InvalidRequestException(location + ".taskIds[" + i + "] — положительный id задания");
            }
            ids.add((long) taskId.asInt());
        }
        if (ids.stream().distinct().count() != ids.size()) {
            throw new InvalidRequestException(location + ".taskIds — повторяющиеся id заданий");
        }
        return ids;
    }

    // ---- helpers ---------------------------------------------------------

    private JsonNode parse(String json) {
        try {
            return objectMapper.readTree(json);
        } catch (Exception e) {
            throw new InvalidRequestException("Контент урока: некорректный JSON");
        }
    }

    private void requireObject(JsonNode node, String field) {
        if (!node.isObject()) {
            throw new InvalidRequestException(field + " должен быть JSON-объектом");
        }
    }

    private void requireNonEmptyString(JsonNode node, String key, String description) {
        JsonNode value = node.get(key);
        if (value == null || !value.isTextual() || value.asText().isBlank()) {
            throw new InvalidRequestException(description + " — обязательная непустая строка");
        }
    }

    private void optionalNonEmptyString(JsonNode node, String key, String description) {
        JsonNode value = node.get(key);
        if (value != null && (!value.isTextual() || value.asText().isBlank())) {
            throw new InvalidRequestException(description + " — если указан, то непустая строка");
        }
    }

    private void requireNonEmptyTextNode(JsonNode value, String description) {
        if (!value.isTextual() || value.asText().isBlank()) {
            throw new InvalidRequestException(description + " — обязательная непустая строка");
        }
    }

    private void requireTextNode(JsonNode value, String description) {
        if (!value.isTextual()) {
            throw new InvalidRequestException(description + " должен быть строкой");
        }
    }

    private void checkKnownFields(JsonNode node, String format, String... allowed) {
        java.util.Set<String> allowedSet = java.util.Set.of(allowed);
        node.properties().forEach(entry -> {
            String name = entry.getKey();
            if (!allowedSet.contains(name)) {
                throw new InvalidRequestException(
                        format + ": неизвестное поле \"" + name + "\". Допустимо: " + String.join(", ", allowed));
            }
        });
    }

    /** «content.sections[0].questions» → «WARM_UP» — для сообщений об ошибках вложенных элементов. */
    private String typeOf(String location) {
        return location.contains(".sections[") ? location.substring(0, location.indexOf(".sections[")) : location;
    }

    private String textOrNull(JsonNode node, String key) {
        JsonNode value = node.get(key);
        return (value != null && value.isTextual()) ? value.asText() : null;
    }
}
