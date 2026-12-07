package com.aitutor.backend.dto.student;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Результат проверки matching-ответа по всему заданию (один шаг на всё задание).
 * Правильных ответов здесь нет никогда — эталон остаётся на бэкенде
 * (data.correctAnswer каждого пункта).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentSubmitMatchingResponse {

    /** Верны ли все пары ответа (вердикт бэкенда). */
    private boolean correct;
    /** Всего попыток (включая текущую) — максимум по открытым пунктам. */
    private Integer attemptsCount;
    /** Закрыта ли работа целиком (все пункты SOLVED/FAILED) — сигнал фронту «Завершить». */
    private boolean allItemsSolved;
}
