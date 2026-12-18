package com.stageflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CvReviewRequest(
    @NotNull UUID companyId,
    @NotBlank @Pattern(regexp = "APPROPRIATE|INAPPROPRIATE") String status,
    @Size(max = 2000) String message
) {}
