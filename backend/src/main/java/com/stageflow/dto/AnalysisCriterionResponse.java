package com.stageflow.dto;

import java.util.List;

public record AnalysisCriterionResponse(
    String category,
    String name,
    Double maxPoints,
    Double awardedPoints,
    List<String> evidence,
    String explanation
) {}
