package com.amine.algovisualizer.quiz;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * One possible answer. At most one choice per question is correct: guaranteed by the partial
 * unique index {@code uk_quiz_choices_one_correct}; "exactly one" is enforced by the admin service.
 */
@Entity
@Table(name = "quiz_choices")
@Getter
@Setter
@NoArgsConstructor
public class QuizChoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "question_id", nullable = false)
    private QuizQuestion question;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false, length = 500)
    private String label;

    @Column(nullable = false)
    private boolean correct;

    public QuizChoice(int position, String label, boolean correct) {
        this.position = position;
        this.label = label;
        this.correct = correct;
    }
}
