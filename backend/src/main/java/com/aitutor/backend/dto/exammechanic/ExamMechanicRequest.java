package com.aitutor.backend.dto.exammechanic;

import com.aitutor.backend.enums.ExamMechanicStatus;
import com.aitutor.backend.enums.ExamType;
import com.aitutor.backend.enums.TaskMechanic;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;
import tools.jackson.databind.JsonNode;

/**
 * POST /admin/exam-mechanics -> создание новой версии экзамен-механики (только ADMIN).
 * format_rules и scoring принимаются структурированным JSON и сохраняются как JSONB-строка.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ExamMechanicRequest {

    /** Стабильная идентичность механики между версиями (например, EGE_LISTENING_MATCHING). */
    @NotBlank(message = "mechanicKey обязателен")
    @Size(max = 64, message = "mechanicKey не длиннее 64 символов")
    private String mechanicKey;

    /** Тип экзамена версии: NONE / EGE / OGE. */
    @NotNull(message = "examType обязателен")
    private ExamType examType;

    /** Год экзамена, к которому относится версия (например, 2027). */
    @NotNull(message = "examYear обязателен")
    private Integer examYear;

    /** Номер задания: "1" или диапазон "19-24". */
    @NotBlank(message = "examTaskNumber обязателен")
    @Size(max = 16, message = "examTaskNumber не длиннее 16 символов")
    private String examTaskNumber;

    @NotBlank(message = "name обязателен")
    @Size(max = 200, message = "name не длиннее 200 символов")
    private String name;

    /** Базовый формат пункта (enum TaskMechanics); null — для новых форматов, которых ещё нет в enum. */
    private TaskMechanic mechanic;

    /** Ключ валидаторов формата в коде. */
    @NotNull(message = "formatVersion обязателен")
    private Integer formatVersion;

    /** Ключ модели скоринга в коде (per_correct / deduction). */
    @NotBlank(message = "scoringModel обязателен")
    @Size(max = 40, message = "scoringModel не длиннее 40 символов")
    private String scoringModel;

    /** Параметры формата (JSON-объект): layout, items, answer и т.п. */
    @NotNull(message = "formatRules обязателен")
    private JsonNode formatRules;

    /** Параметры баллов (JSON-объект): maxScore, perError, pointsPerCorrect и т.п. */
    @NotNull(message = "scoring обязателен")
    private JsonNode scoring;

    /** Критерии оценки (HTML из rich-редактора); необязательное — у части механик критериев нет. */
    private String criteria;

    @NotNull(message = "validFromYear обязателен")
    private Integer validFromYear;

    /** NULL = действует по настоящее время. */
    private Integer validToYear;

    /** Статус версии; null -> в сервисе проставляется ACTIVE. */
    private ExamMechanicStatus status;
}
