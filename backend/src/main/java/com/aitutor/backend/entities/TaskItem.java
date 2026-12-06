package com.aitutor.backend.entities;

import com.aitutor.backend.enums.ItemType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Getter
@Setter
@Entity
@Table(name = "task_items")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class TaskItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", nullable = false)
    private Task task;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_type", nullable = false, length = 30)
    private ItemType itemType;

    /**
     * Текст пункта. Используется для WORD_FORMATION/GAP_FILL/TFNS.
     * Для MATCHING = NULL (текст пункта хранится в data).
     */
    private String prompt;

    /**
     * Текстовый эталон ответа. Используется для WORD_FORMATION/GAP_FILL/TFNS.
     * Для MATCHING = NULL (эталон хранится в data.correctAnswer).
     */
    @Column(name = "correct_answer", length = 200)
    private String correctAnswer;

    /** Специфика пункта (JSONB): для MATCHING — data {text, correctAnswer, explanation?}. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "data", columnDefinition = "jsonb")
    private String data;

    @Column(nullable = false)
    @Builder.Default
    private Integer position = 0;
}
