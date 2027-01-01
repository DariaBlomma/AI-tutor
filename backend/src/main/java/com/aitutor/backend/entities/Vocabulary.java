package com.aitutor.backend.entities;

import com.aitutor.backend.enums.VocabularyMode;
import com.aitutor.backend.enums.VocabularyScope;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Словарь: список слов ({@link VocabularyWord}) для курса (курс обязателен, урок — опционально).
 * Два независимых параметра: {@link #mode} — как проходится словарь, {@link #scope} — для кого.
 * Ученики, которым словарь назначен, — vocabulary_students (миграция 043): INDIVIDUAL — ровно
 * один ученик, SHARED — сколько угодно; правило проверяется на сервисном уровне.
 * Общие словары видны всем учителям, индивидуальные — только автору ({@link #createdBy}).
 * Таблица: vocabularies. Soft-delete через deletedAt.
 */
@Getter
@Setter
@Entity
@Table(name = "vocabularies")
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Vocabulary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    private Course course;

    /** Урок, к которому привязан словарь; null — словарь на уровне курса. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lesson_id")
    private Lesson lesson;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VocabularyMode mode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private VocabularyScope scope;

    @Column(nullable = false, length = 300)
    private String title;

    /** Автор словаря — учитель. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", nullable = false)
    private User createdBy;

    /** Ученики, которым словарь назначен (vocabulary_students). */
    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "vocabulary_students",
            joinColumns = @JoinColumn(name = "vocabulary_id"),
            inverseJoinColumns = @JoinColumn(name = "student_id")
    )
    @Builder.Default
    private Set<User> students = new HashSet<>();

    @OneToMany(mappedBy = "vocabulary", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<VocabularyWord> words = new ArrayList<>();

    @Column(name = "deleted_at")
    private Instant deletedAt;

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
