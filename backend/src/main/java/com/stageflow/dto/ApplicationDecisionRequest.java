package com.stageflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;

public record ApplicationDecisionRequest(
    @NotNull
    java.util.UUID companyId,
    @NotBlank
    @Pattern(regexp = "UNDER_REVIEW|SHORTLISTED|ACCEPTED|REJECTED")
    String status,
    @Size(max = 2000)
    String message
) {}
