package com.stageflow.dto;

import java.util.List;
import java.util.UUID;

public record AnalyzeResponse(
    UUID id,
    String candidateName,
    String offerTitle,
    String rubricName,
    Integer rubricVersion,
    Integer scoreTotal,
    Integer scoreSkills,
    Integer scoreExperience,
    Integer scoreProjects,
    Integer scoreEducation,
    List<AnalysisCriterionResponse> details,
    List<String> commonSkills,
    List<String> missingSkills,
    String modelVersion,
    Integer latencyMs
) {}
