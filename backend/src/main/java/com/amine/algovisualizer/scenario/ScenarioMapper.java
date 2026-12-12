package com.amine.algovisualizer.scenario;

import com.amine.algovisualizer.scenario.dto.ScenarioResponse;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper
public interface ScenarioMapper {

    @Mapping(target = "algorithmCode", source = "algorithm.code")
    @Mapping(target = "isPublic", source = "publicScenario")
    @Mapping(target = "ownerUsername", source = "user.username")
    @Mapping(target = "inputSize",
            expression = "java(ScenarioInputValidator.sizeOf(scenario.getInputType(), scenario.getInputData()))")
    ScenarioResponse toResponse(Scenario scenario);
}
