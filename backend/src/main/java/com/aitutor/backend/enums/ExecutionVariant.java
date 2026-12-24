package com.aitutor.backend.enums;

/**
 * Вариант выполнения назначения (student_work.execution_variant).
 * Задаётся учителем при назначении и после этого не меняется.
 * TRAINING — тренировочный вариант (значение по умолчанию, в том числе для всех
 * назначений, созданных до введения фичи);
 * TEST     — контрольная работа.
 */
public enum ExecutionVariant {
    TRAINING,
    TEST
}
