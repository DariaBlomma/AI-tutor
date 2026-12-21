package com.aitutor.backend.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * Ручная проверка учителем устной работы ученика (work_reviews, миграция 020), 1:1 к student_work.
 * Расшифровка ответа, балл (0..maxScore экзамен-механики), ошибки и комментарий — HTML из Tiptap;
 * в ошибках и комментарии допустима цветная разметка по легенде устной части.
 */
@Getter
@Setter
@Entity
@Table(name = "work_reviews")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class WorkReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_work_id", nullable = false, unique = true)
    private StudentWork studentWork;

    /** Расшифровка устного ответа ученика. */
    @Column(name = "transcript_html", nullable = false)
    private String transcriptHtml;

    /** Выставленный балл; верхняя граница — maxScore экзамен-механики задания. */
    @Column(nullable = false)
    private Integer score;

    /** Ошибки с цветной разметкой (необязательно). */
    @Column(name = "errors_html")
    private String errorsHtml;

    /** Комментарий с цветной разметкой (необязательно). */
    @Column(name = "comment_html")
    private String commentHtml;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reviewed_by", nullable = false)
    private User reviewedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = Instant.now();
    }
}
