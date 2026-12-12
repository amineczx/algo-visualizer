package com.amine.algovisualizer.algorithm;

import com.amine.algovisualizer.algorithm.dto.AlgorithmResponse;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface AlgorithmMapper {

    /** The three flat time complexity columns become a nested object in the API. */
    @Mapping(target = "timeComplexity", source = ".")
    AlgorithmResponse toResponse(Algorithm algorithm);

    List<AlgorithmResponse> toResponses(List<Algorithm> algorithms);

    @Mapping(target = "best", source = "timeComplexityBest")
    @Mapping(target = "average", source = "timeComplexityAvg")
    @Mapping(target = "worst", source = "timeComplexityWorst")
    AlgorithmResponse.TimeComplexity toTimeComplexity(Algorithm algorithm);
}
