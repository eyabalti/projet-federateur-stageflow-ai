package com.stageflow.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AnalysisHistoryResponse(
    UUID id,
    String candidateName,
    String offerTitle,
    Integer scoreTotal,
    String modelVersion,
    OffsetDateTime createdAt
) {}
