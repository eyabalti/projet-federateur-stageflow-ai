package com.stageflow.dto;

import java.util.UUID;

public record OfferResponse(
    UUID id,
    String title,
    String description,
    String domain,
    String location,
    String duration,
    String status,
    UUID companyId,
    String companyName,
    java.time.OffsetDateTime createdAt
) {}
