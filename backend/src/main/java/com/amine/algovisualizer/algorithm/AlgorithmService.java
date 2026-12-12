package com.amine.algovisualizer.algorithm;

import com.amine.algovisualizer.algorithm.dto.AlgorithmResponse;
import com.amine.algovisualizer.common.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AlgorithmService {

    private final AlgorithmRepository algorithmRepository;
    private final AlgorithmMapper algorithmMapper;

    public AlgorithmService(AlgorithmRepository algorithmRepository, AlgorithmMapper algorithmMapper) {
        this.algorithmRepository = algorithmRepository;
        this.algorithmMapper = algorithmMapper;
    }

    public List<AlgorithmResponse> findAll() {
        return algorithmMapper.toResponses(algorithmRepository.findAllByOrderByIdAsc());
    }

    /** Case-insensitive lookup; an unknown code is a 404 (it is a resource path, not a filter). */
    public AlgorithmResponse findByCode(String code) {
        return algorithmMapper.toResponse(getByCode(parse(code)));
    }

    /** Used by the other features (scenarios, runs, quizzes) to resolve an algorithm. */
    public Algorithm getByCode(AlgorithmCode code) {
        return algorithmRepository.findByCode(code)
                .orElseThrow(() -> ResourceNotFoundException.of("Algorithm", code));
    }

    private static AlgorithmCode parse(String code) {
        try {
            return AlgorithmCode.valueOf(code.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw ResourceNotFoundException.of("Algorithm", code);
        }
    }
}
