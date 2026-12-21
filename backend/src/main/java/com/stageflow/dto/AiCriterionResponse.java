package com.stageflow.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

public record AiCriterionResponse(
    String category,
    String name,
    @JsonProperty("max_points") Double maxPoints,
    @JsonProperty("awarded_points") Double awardedPoints,
    List<String> evidence,
    String explanation
) {}
