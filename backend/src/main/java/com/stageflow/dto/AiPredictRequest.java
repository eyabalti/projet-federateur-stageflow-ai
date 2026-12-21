package com.stageflow.dto;

public record AiPredictRequest(
    String candidate_name,
    String offer_title,
    String cv_path,
    String offer_path,
    String rubric_path
) {}
