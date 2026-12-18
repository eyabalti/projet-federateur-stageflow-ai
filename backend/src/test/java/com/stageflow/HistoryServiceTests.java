package com.stageflow;

import com.stageflow.repository.AiAnalysisRepository;
import com.stageflow.exception.ResourceNotFoundException;
import com.stageflow.entity.AiAnalysis;
import com.stageflow.service.HistoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class HistoryServiceTests {
    private AiAnalysisRepository repository;
    private HistoryService service;

    @BeforeEach
    void setUp() {
        repository = mock(AiAnalysisRepository.class);
        service = new HistoryService(repository);
    }

    @Test
    void historyListIsScopedToCompany() {
        UUID companyId = UUID.randomUUID();

        service.getAll(companyId);

        verify(repository).findAllVisibleToCompany(companyId);
        verify(repository, never()).findAll();
    }

    @Test
    void analysisFromAnotherCompanyIsNotFound() {
        UUID analysisId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        when(repository.findVisibleById(analysisId, companyId))
            .thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> service.getById(analysisId, companyId));
        verify(repository).findVisibleById(analysisId, companyId);
    }

    @Test
    void freeCvAnalysisHistoryUsesStoredCandidateAndOfferNames() {
        UUID companyId = UUID.randomUUID();
        AiAnalysis analysis = new AiAnalysis();
        analysis.setRequestedBy(companyId);
        analysis.setModelVersion("StageFlow-Semantic-Ollama-1.1");
        analysis.setScoreTotal((short) 82);
        analysis.setStructuredOutput(new ObjectMapper().createObjectNode()
            .put("candidate_name", "CV importé")
            .put("offer_title", "Stage Data")
        );
        when(repository.findAllVisibleToCompany(companyId)).thenReturn(List.of(analysis));

        var result = service.getAll(companyId).get(0);

        assertEquals("CV importé", result.candidateName());
        assertEquals("Stage Data", result.offerTitle());
        assertEquals(82, result.scoreTotal());
    }
}
