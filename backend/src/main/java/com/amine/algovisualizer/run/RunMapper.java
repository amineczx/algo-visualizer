package com.amine.algovisualizer.run;

import com.amine.algovisualizer.run.dto.RunResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface RunMapper {

    @Mapping(target = "algorithmCode", source = "algorithm.code")
    @Mapping(target = "scenarioId", source = "scenario.id")
    RunResponse toResponse(Run run);
}
