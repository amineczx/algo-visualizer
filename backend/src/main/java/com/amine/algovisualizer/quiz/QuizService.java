package com.amine.algovisualizer.quiz;

import com.amine.algovisualizer.algorithm.AlgorithmCode;
import com.amine.algovisualizer.common.exception.ResourceNotFoundException;
import com.amine.algovisualizer.common.web.PageResponse;
import com.amine.algovisualizer.quiz.dto.QuizResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Public, read-only access to the quizzes. */
@Service
public class QuizService {

    private final QuizRepository quizRepository;
    private final QuizMapper quizMapper;

    public QuizService(QuizRepository quizRepository, QuizMapper quizMapper) {
        this.quizRepository = quizRepository;
        this.quizMapper = quizMapper;
    }

    @Transactional(readOnly = true)
    public PageResponse<QuizResponse> list(AlgorithmCode algorithmCode, Pageable pageable) {
        Page<Quiz> page = algorithmCode == null
                ? quizRepository.findAllBy(pageable)
                : quizRepository.findByAlgorithmCode(algorithmCode, pageable);
        return PageResponse.of(page, quizMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public QuizResponse get(Long id) {
        return quizMapper.toResponse(getQuiz(id));
    }

    /** Called inside the transaction of the caller (e.g. an attempt submission). */
    Quiz getQuiz(Long id) {
        return quizRepository.findWithAlgorithmById(id).orElseThrow(() -> ResourceNotFoundException.of("Quiz", id));
    }
}
