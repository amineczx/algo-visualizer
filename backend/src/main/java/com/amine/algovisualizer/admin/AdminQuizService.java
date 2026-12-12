package com.amine.algovisualizer.admin;

import com.amine.algovisualizer.admin.dto.AdminChoiceRequest;
import com.amine.algovisualizer.admin.dto.AdminQuestionRequest;
import com.amine.algovisualizer.admin.dto.AdminQuizRequest;
import com.amine.algovisualizer.admin.dto.AdminQuizResponse;
import com.amine.algovisualizer.algorithm.AlgorithmService;
import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.common.exception.ResourceNotFoundException;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.quiz.Quiz;
import com.amine.algovisualizer.quiz.QuizChoice;
import com.amine.algovisualizer.quiz.QuizChoiceRepository;
import com.amine.algovisualizer.quiz.QuizQuestion;
import com.amine.algovisualizer.quiz.QuizQuestionRepository;
import com.amine.algovisualizer.quiz.QuizRepository;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Quiz authoring. Invariant enforced here (and by the partial unique index uk_quiz_choices_one_correct):
 * every question has between 2 and 6 choices, exactly one of them correct.
 *
 * <p>PostgreSQL checks a unique index row by row, and Hibernate does not order the UPDATEs of a flush:
 * moving the "correct" flag therefore first clears the old one and flushes, then sets the new one.
 */
@Service
@Transactional
public class AdminQuizService {

    static final int MIN_CHOICES = 2;
    static final int MAX_CHOICES = 6;

    private final QuizRepository quizRepository;
    private final QuizQuestionRepository questionRepository;
    private final QuizChoiceRepository choiceRepository;
    private final AlgorithmService algorithmService;
    private final AdminMapper mapper;
    private final EntityManager entityManager;

    public AdminQuizService(QuizRepository quizRepository, QuizQuestionRepository questionRepository,
                            QuizChoiceRepository choiceRepository, AlgorithmService algorithmService,
                            AdminMapper mapper, EntityManager entityManager) {
        this.quizRepository = quizRepository;
        this.questionRepository = questionRepository;
        this.choiceRepository = choiceRepository;
        this.algorithmService = algorithmService;
        this.mapper = mapper;
        this.entityManager = entityManager;
    }

    // ------------------------------------------------------------------ quizzes

    @Transactional(readOnly = true)
    public PageResponse<AdminQuizResponse> list(Pageable pageable) {
        return PageResponse.of(quizRepository.findAllBy(pageable), mapper::toResponse);
    }

    @Transactional(readOnly = true)
    public AdminQuizResponse get(Long id) {
        return mapper.toResponse(findQuiz(id));
    }

    public AdminQuizResponse create(AdminQuizRequest request) {
        Quiz quiz = new Quiz();
        apply(quiz, request);
        return mapper.toResponse(quizRepository.saveAndFlush(quiz));
    }

    public AdminQuizResponse update(Long id, AdminQuizRequest request) {
        Quiz quiz = findQuiz(id);
        apply(quiz, request);
        return mapper.toResponse(quizRepository.saveAndFlush(quiz));
    }

    /** Also deletes the attempts of this quiz (ON DELETE CASCADE): their scores leave the leaderboard. */
    public void delete(Long id) {
        quizRepository.delete(findQuiz(id));
    }

    // ------------------------------------------------------------------ questions

    public AdminQuizResponse.Question addQuestion(Long quizId, AdminQuestionRequest request) {
        validateChoices(request.choices());
        Quiz quiz = findQuiz(quizId);
        QuizQuestion question = new QuizQuestion();
        question.setPosition(request.position() != null ? request.position() : nextQuestionPosition(quiz));
        applyFields(question, request);
        addChoices(question, request.choices());
        quiz.addQuestion(question);
        entityManager.flush();
        return mapper.toResponse(question);
    }

    /** Replaces the question and all its choices. */
    public AdminQuizResponse.Question updateQuestion(Long questionId, AdminQuestionRequest request) {
        validateChoices(request.choices());
        QuizQuestion question = findQuestion(questionId);
        if (request.position() != null) {
            question.setPosition(request.position());
        }
        applyFields(question, request);
        // Hibernate runs INSERTs before orphan DELETEs: remove the old choices first, or the new correct
        // choice would collide with the old one on the unique index
        question.getChoices().clear();
        entityManager.flush();
        addChoices(question, request.choices());
        entityManager.flush();
        return mapper.toResponse(question);
    }

    public void deleteQuestion(Long questionId) {
        QuizQuestion question = findQuestion(questionId);
        question.getQuiz().getQuestions().remove(question);
    }

    // ------------------------------------------------------------------ choices

    public AdminQuizResponse.Question addChoice(Long questionId, AdminChoiceRequest request) {
        QuizQuestion question = findQuestion(questionId);
        if (question.getChoices().size() >= MAX_CHOICES) {
            throw new ConflictException("A question cannot have more than " + MAX_CHOICES + " choices");
        }
        if (request.isCorrect()) {
            clearCorrectChoice(question);
        }
        int position = request.position() != null ? request.position() : nextChoicePosition(question);
        question.addChoice(new QuizChoice(position, request.label().strip(), request.isCorrect()));
        entityManager.flush();
        return mapper.toResponse(question);
    }

    public AdminQuizResponse.Question updateChoice(Long choiceId, AdminChoiceRequest request) {
        QuizChoice choice = findChoice(choiceId);
        QuizQuestion question = choice.getQuestion();
        if (choice.isCorrect() && Boolean.FALSE.equals(request.correct())) {
            throw new ConflictException("A question must keep exactly one correct choice: "
                    + "mark another choice as correct instead");
        }
        if (request.isCorrect() && !choice.isCorrect()) {
            clearCorrectChoice(question);
            choice.setCorrect(true);
        }
        choice.setLabel(request.label().strip());
        if (request.position() != null) {
            choice.setPosition(request.position());
        }
        entityManager.flush();
        return mapper.toResponse(question);
    }

    public void deleteChoice(Long choiceId) {
        QuizChoice choice = findChoice(choiceId);
        QuizQuestion question = choice.getQuestion();
        if (choice.isCorrect()) {
            throw new ConflictException("The correct choice cannot be deleted: mark another choice as correct first");
        }
        if (question.getChoices().size() <= MIN_CHOICES) {
            throw new ConflictException("A question must keep at least " + MIN_CHOICES + " choices");
        }
        question.getChoices().remove(choice);
    }

    // ------------------------------------------------------------------ helpers

    private void apply(Quiz quiz, AdminQuizRequest request) {
        quiz.setAlgorithm(algorithmService.getByCode(request.algorithmCode()));
        quiz.setTitle(request.title().strip());
        quiz.setDescription(request.description() == null || request.description().isBlank()
                ? null : request.description().strip());
    }

    private static void applyFields(QuizQuestion question, AdminQuestionRequest request) {
        question.setQuestionType(request.type());
        question.setPrompt(request.prompt().strip());
        question.setExplanation(request.explanation().strip());
    }

    private static void addChoices(QuizQuestion question, List<AdminChoiceRequest> choices) {
        for (int i = 0; i < choices.size(); i++) {
            AdminChoiceRequest choice = choices.get(i);
            int position = choice.position() != null ? choice.position() : i + 1;
            question.addChoice(new QuizChoice(position, choice.label().strip(), choice.isCorrect()));
        }
    }

    private static void validateChoices(List<AdminChoiceRequest> choices) {
        long correct = choices.stream().filter(AdminChoiceRequest::isCorrect).count();
        if (correct != 1) {
            throw new InvalidRequestException("choices", "must contain exactly one correct choice (found " + correct + ")");
        }
    }

    private void clearCorrectChoice(QuizQuestion question) {
        question.getChoices().forEach(c -> c.setCorrect(false));
        entityManager.flush();
    }

    private static int nextQuestionPosition(Quiz quiz) {
        return quiz.getQuestions().stream().mapToInt(QuizQuestion::getPosition).max().orElse(0) + 1;
    }

    private static int nextChoicePosition(QuizQuestion question) {
        return question.getChoices().stream().mapToInt(QuizChoice::getPosition).max().orElse(0) + 1;
    }

    private Quiz findQuiz(Long id) {
        return quizRepository.findWithAlgorithmById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Quiz", id));
    }

    private QuizQuestion findQuestion(Long id) {
        return questionRepository.findWithChoicesById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Question", id));
    }

    private QuizChoice findChoice(Long id) {
        return choiceRepository.findWithQuestionById(id)
                .orElseThrow(() -> ResourceNotFoundException.of("Choice", id));
    }
}
