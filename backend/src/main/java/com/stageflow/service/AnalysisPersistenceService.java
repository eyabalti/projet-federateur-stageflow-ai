package com.stageflow.service;

import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.stageflow.dto.AnalysisCriterionResponse;
import com.stageflow.dto.AiPredictResponse;
import com.stageflow.entity.AiAnalysis;
import com.stageflow.entity.Application;
import com.stageflow.exception.ResourceNotFoundException;
import com.stageflow.repository.AiAnalysisRepository;
import com.stageflow.repository.ApplicationRepository;
import com.stageflow.repository.CvDocumentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

@Service
public class AnalysisPersistenceService {
    private final ApplicationRepository applicationRepository;
    private final CvDocumentRepository cvDocumentRepository;
    private final AiAnalysisRepository aiAnalysisRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    public AnalysisPersistenceService(
        ApplicationRepository applicationRepository,
        CvDocumentRepository cvDocumentRepository,
        AiAnalysisRepository aiAnalysisRepository,
        AuditLogService auditLogService,
        ObjectMapper objectMapper
    ) {
        this.applicationRepository = applicationRepository;
        this.cvDocumentRepository = cvDocumentRepository;
        this.aiAnalysisRepository = aiAnalysisRepository;
        this.auditLogService = auditLogService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public ApplicationAnalysisContext loadApplicationContext(UUID applicationId, UUID requestedBy) {
        Application application = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable : " + applicationId));
        if (!application.getOffer().getCompanyId().equals(requestedBy)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette candidature ne concerne pas votre entreprise.");
        }
        if (application.getCvId() == null) {
            throw new ResourceNotFoundException("Aucun CV PDF n’est associé à cette candidature.");
        }
        var cvDocument = cvDocumentRepository.findById(application.getCvId())
            .orElseThrow(() -> new ResourceNotFoundException("CV introuvable : " + application.getCvId()));

        return new ApplicationAnalysisContext(
            applicationId,
            requestedBy,
            application.getStudent().getFullName(),
            application.getOffer().getTitle(),
            application.getOffer().getDomain(),
            application.getOffer().getDescription(),
            cvDocument.getFilePath()
        );
    }

    @Transactional
    public UUID startAnalysis(UUID applicationId, UUID requestedBy, String candidateName, String offerTitle) {
        Application application = applicationId == null ? null : applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable : " + applicationId));
        AiAnalysis analysis = new AiAnalysis();
        analysis.setApplication(application);
        analysis.setRequestedBy(requestedBy);
        analysis.setModelVersion("pending");
        analysis.setStatus("PENDING");
        ObjectNode output = objectMapper.createObjectNode();
        output.put("candidate_name", candidateName);
        output.put("offer_title", offerTitle);
        output.put("status", "PENDING");
        analysis.setStructuredOutput(output);
        analysis = aiAnalysisRepository.save(analysis);
        return analysis.getId();
    }

    @Transactional
    public AiAnalysis completeAnalysis(
        UUID analysisId,
        AiPredictResponse prediction,
        List<AnalysisCriterionResponse> details
    ) {
        AiAnalysis analysis = findAnalysis(analysisId);
        analysis.setModelVersion(prediction.modelVersion());
        analysis.setStatus("SUCCESS");
        analysis.setScoreTotal(prediction.scoreTotal().shortValue());
        analysis.setScoreSkills(prediction.scoreCompetences().shortValue());
        analysis.setScoreExperience(prediction.scoreExperiences().shortValue());
        analysis.setScoreProjects(prediction.scoreProjects().shortValue());
        analysis.setScoreEducation(prediction.scoreEducation().shortValue());
        analysis.setLatencyMs((int) Math.round(prediction.latencyMs()));
        analysis.setErrorMessage(null);

        ObjectNode output = objectMapper.createObjectNode();
        output.put("candidate_name", analysis.getStructuredOutput().path("candidate_name").asText());
        output.put("offer_title", analysis.getStructuredOutput().path("offer_title").asText());
        output.put("rubric_name", prediction.rubricName());
        output.put("rubric_version", prediction.rubricVersion());
        output.put("score_total", prediction.scoreTotal());
        output.put("score_competences", prediction.scoreCompetences());
        output.put("score_experiences", prediction.scoreExperiences());
        output.put("score_projets", prediction.scoreProjects());
        output.put("score_formation", prediction.scoreEducation());
        output.put("model_version", prediction.modelVersion());
        output.put("latency_ms", Math.round(prediction.latencyMs()));
        output.set("competences_communes", objectMapper.valueToTree(prediction.commonSkills()));
        output.set("competences_manquantes", objectMapper.valueToTree(prediction.missingSkills()));
        output.set("details", objectMapper.valueToTree(details));
        output.put("message", "Score indicatif : la décision finale appartient au recruteur");
        analysis.setStructuredOutput(output);

        AiAnalysis saved = aiAnalysisRepository.save(analysis);
        auditLogService.record(analysis.getRequestedBy(), "RUN_ANALYSIS",
            analysis.getApplication() == null ? "analysis" : "application",
            analysis.getApplication() == null ? analysis.getId() : analysis.getApplication().getId(),
            Map.of("analysis_id", analysis.getId().toString(), "status", "SUCCESS", "latency_ms", analysis.getLatencyMs()));
        return saved;
    }

    @Transactional
    public void failAnalysis(UUID analysisId, String message, int elapsedMs) {
        AiAnalysis analysis = findAnalysis(analysisId);
        analysis.setStatus("FAILED");
        analysis.setModelVersion("StageFlow-Semantic-Ollama");
        analysis.setLatencyMs(Math.max(0, elapsedMs));
        analysis.setErrorMessage(message);
        ObjectNode output = objectMapper.createObjectNode();
        output.put("candidate_name", analysis.getStructuredOutput().path("candidate_name").asText());
        output.put("offer_title", analysis.getStructuredOutput().path("offer_title").asText());
        output.put("status", "FAILED");
        output.put("error", message);
        analysis.setStructuredOutput(output);
        aiAnalysisRepository.save(analysis);

        Map<String, Object> details = new HashMap<>();
        details.put("analysis_id", analysis.getId().toString());
        details.put("status", "FAILED");
        details.put("latency_ms", elapsedMs);
        auditLogService.record(analysis.getRequestedBy(), "RUN_ANALYSIS",
            analysis.getApplication() == null ? "analysis" : "application",
            analysis.getApplication() == null ? analysis.getId() : analysis.getApplication().getId(), details);
    }

    private AiAnalysis findAnalysis(UUID analysisId) {
        return aiAnalysisRepository.findById(analysisId)
            .orElseThrow(() -> new ResourceNotFoundException("Analyse introuvable : " + analysisId));
    }

    public record ApplicationAnalysisContext(
        UUID applicationId,
        UUID requestedBy,
        String candidateName,
        String offerTitle,
        String domain,
        String description,
        String cvFilePath
    ) {
        public String absoluteCvPath(Path projectRoot) {
            return projectRoot.resolve(cvFilePath).toString();
        }
    }
}
