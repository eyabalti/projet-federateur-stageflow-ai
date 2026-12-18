package com.stageflow.dto;

import java.util.UUID;

import jakarta.validation.constraints.NotNull;

public record AnalyzeRequest(
    @NotNull UUID applicationId,
    @NotNull UUID requestedBy
) {}
