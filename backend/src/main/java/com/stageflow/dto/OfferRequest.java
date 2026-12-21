package com.stageflow.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OfferRequest(
    @NotBlank @Size(min = 5, max = 200) String title,
    @NotBlank @Size(min = 5) String description,
    String domain,
    String location,
    String duration,
    java.util.UUID companyId
) {}
