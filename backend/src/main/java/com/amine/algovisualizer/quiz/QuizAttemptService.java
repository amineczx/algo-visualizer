package com.amine.algovisualizer.quiz;

import com.amine.algovisualizer.common.exception.ConflictException;
import com.amine.algovisualizer.common.exception.FieldError;
import com.amine.algovisualizer.common.exception.InvalidRequestException;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.progress.ProgressPolicy;
import com.amine.algovisualizer.progress.ProgressService;
import com.amine.algovisualizer.quiz.dto.AttemptRequest;
import com.amine.algovisualizer.quiz.dto.AttemptResultResponse;
import com.amine.algovisualizer.quiz.dto.AttemptResultResponse.QuestionResult;
import com.amine.algovisualizer.quiz.dto.AttemptSummaryResponse;
import com.amine.algovisualizer.user.UserService;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Quiz attempts. The correction is done by the server only: the client never receives the correct
 * answers before submitting, so the score cannot be forged.
 */
@Service
public class QuizAttemptService {

    private final QuizService quizService;
    private final QuizAttemptRepository attemptRepository;
    private final UserService userService;
    private final ProgressService progressService;
    private final QuizMapper quizMapper;

    public QuizAttemptService(QuizService quizService, QuizAttemptRepository attemptRepository,
                              UserService userService, ProgressService progressService, QuizMapper quizMapper) {
        this.quizService = quizService;
        this.attemptRepository = attemptRepository;
        this.userService = userService;
        this.progressService = progressService;
        this.quizMapper = quizMapper;
    }

    /** Corrects, stores the attempt and updates the progress, in one transaction. */
    @Transactional
    public AttemptResultResponse submit(UUID userId, Long quizId, AttemptRequest request) {
        Quiz quiz = quizService.getQuiz(quizId);
        List<QuizQuestion> questions = quiz.getQuestions();
        if (questions.isEmpty()) {
            throw new ConflictException("This quiz has no questions yet");
        }
        Map<Long, Long> selectedByQuestion = validateAnswers(questions, request.answers());

        List<QuestionResult> results = new ArrayList<>();
        ArrayNode snapshot = JsonNodeFactory.instance.arrayNode();
        int score = 0;
        for (QuizQuestion question : questions) {
            Long selected = selectedByQuestion.get(question.getId());
            Long correctId = question.correctChoice().map(QuizChoice::getId).orElse(null);
            boolean correct = selected != null && selected.equals(correctId);
            if (correct) {
                score++;
            }
            results.add(new QuestionResult(question.getId(), selected, correctId, correct, question.getExplanation()));
            snapshot.addObject().put("questionId", question.getId()).put("choiceId", selected).put("correct", correct);
        }

        QuizAttempt attempt = new QuizAttempt();
        attempt.setUser(userService.getUser(userId));
        attempt.setQuiz(quiz);
        attempt.setScore(score);
        attempt.setMaxScore(questions.size());
        attempt.setAnswers(snapshot);
        attemptRepository.save(attempt);

        int percentage = attempt.percentage();
        progressService.recordQuizScore(userId, quiz.getAlgorithm().getId(), percentage);

        return new AttemptResultResponse(attempt.getId(), quiz.getId(), quiz.getAlgorithm().getCode(), score,
                questions.size(), percentage, ProgressPolicy.isPassing(percentage), results,
                progressService.getAlgorithmProgress(userId, quiz.getAlgorithm()), attempt.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public PageResponse<AttemptSummaryResponse> history(UUID userId, Pageable pageable) {
        return PageResponse.of(attemptRepository.findByUserId(userId, pageable), quizMapper::toSummary);
    }

    /**
     * Each answer must refer to a question of this quiz, at most once, and to a choice of that question.
     *
     * @return selected choice id by question id
     */
    private static Map<Long, Long> validateAnswers(List<QuizQuestion> questions, List<AttemptRequest.Answer> answers) {
        Map<Long, QuizQuestion> questionsById = new HashMap<>();
        questions.forEach(q -> questionsById.put(q.getId(), q));

        Map<Long, Long> selected = new HashMap<>();
        List<FieldError> errors = new ArrayList<>();
        for (int i = 0; i < answers.size(); i++) {
            AttemptRequest.Answer answer = answers.get(i);
            QuizQuestion question = questionsById.get(answer.questionId());
            if (question == null) {
                errors.add(new FieldError("answers[" + i + "].questionId", "does not belong to this quiz"));
            } else if (selected.containsKey(answer.questionId())) {
                errors.add(new FieldError("answers[" + i + "].questionId", "is answered more than once"));
            } else if (question.findChoice(answer.choiceId()).isEmpty()) {
                errors.add(new FieldError("answers[" + i + "].choiceId", "is not a choice of question " + question.getId()));
            } else {
                selected.put(answer.questionId(), answer.choiceId());
            }
        }
        if (!errors.isEmpty()) {
            throw new InvalidRequestException(errors);
        }
        return selected;
    }
}
