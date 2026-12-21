package com.stageflow.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

public record AiPredictResponse(
    @JsonProperty("candidate_name") String candidateName,
    @JsonProperty("offer_title") String offerTitle,
    @JsonProperty("rubric_name") String rubricName,
    @JsonProperty("rubric_version") Integer rubricVersion,
    @JsonProperty("model_version") String modelVersion,
    @JsonProperty("score_competences") Integer scoreCompetences,
    @JsonProperty("score_experiences") Integer scoreExperiences,
    @JsonProperty("score_projets") Integer scoreProjects,
    @JsonProperty("score_formation") Integer scoreEducation,
    @JsonProperty("score_total") Integer scoreTotal,
    @JsonProperty("competences_presentes") List<String> commonSkills,
    @JsonProperty("competences_manquantes") List<String> missingSkills,
    @JsonProperty("latency_ms") Double latencyMs,
    List<AiCriterionResponse> details
) {}
