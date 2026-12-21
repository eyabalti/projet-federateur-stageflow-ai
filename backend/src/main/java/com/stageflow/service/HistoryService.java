package com.stageflow.service;

import java.util.List;
import java.util.UUID;

import com.stageflow.dto.AnalysisHistoryResponse;
import com.stageflow.entity.AiAnalysis;
import com.stageflow.exception.ResourceNotFoundException;
import com.stageflow.repository.AiAnalysisRepository;
import org.springframework.stereotype.Service;

@Service
public class HistoryService {

    private final AiAnalysisRepository aiAnalysisRepository;

    /**
     * Creates a history service.
     *
     * @param repository analysis repository
     */
    public HistoryService(final AiAnalysisRepository repository) {
        this.aiAnalysisRepository = repository;
    }

    /**
     * Lists analyses visible to a company.
     *
     * @param companyId company identifier
     * @return analysis history
     */
    public List<AnalysisHistoryResponse> getAll(final UUID companyId) {
        return aiAnalysisRepository.findAllVisibleToCompany(companyId).stream()
            .map(this::toResponse)
            .toList();
    }

    /**
     * Gets one visible analysis.
     *
     * @param id analysis identifier
     * @param companyId company identifier
     * @return analysis history
     */
    public AnalysisHistoryResponse getById(final UUID id,
            final UUID companyId) {
        AiAnalysis analysis = aiAnalysisRepository.findVisibleById(id, companyId)
            .orElseThrow(() -> new ResourceNotFoundException("Analyse introuvable : " + id));
        return toResponse(analysis);
    }

    private AnalysisHistoryResponse toResponse(AiAnalysis analysis) {
        var application = analysis.getApplication();
        var output = analysis.getStructuredOutput();
        String candidateName = application == null
            ? outputText(output, "candidate_name", "CV importé")
            : application.getStudent().getFullName();
        String offerTitle = application == null
            ? outputText(output, "offer_title", "Offre inconnue")
            : application.getOffer().getTitle();
        return new AnalysisHistoryResponse(
            analysis.getId(),
            candidateName,
            offerTitle,
            analysis.getScoreTotal() == null ? null : analysis.getScoreTotal().intValue(),
            analysis.getModelVersion(),
            analysis.getCreatedAt()
        );
    }

    private String outputText(tools.jackson.databind.JsonNode output, String field, String fallback) {
        if (output == null) {
            return fallback;
        }
        String value = output.path(field).asText();
        return value.isBlank() ? fallback : value;
    }
}
