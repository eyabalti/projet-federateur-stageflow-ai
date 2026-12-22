package com.stageflow;

import com.stageflow.dto.AiCriterionResponse;
import com.stageflow.dto.AiPredictRequest;
import com.stageflow.dto.AiPredictResponse;
import com.stageflow.entity.AiAnalysis;
import com.stageflow.entity.Offer;
import com.stageflow.repository.OfferRepository;
import com.stageflow.service.AiClientService;
import com.stageflow.service.AnalysisPersistenceService;
import com.stageflow.service.AnalysisService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AnalysisServiceTests {
    private OfferRepository offerRepository;
    private AiClientService aiClientService;
    private AnalysisPersistenceService analysisPersistenceService;
    private AnalysisService service;

    @BeforeEach
    void setUp() {
        offerRepository = mock(OfferRepository.class);
        aiClientService = mock(AiClientService.class);
        analysisPersistenceService = mock(AnalysisPersistenceService.class);
        service = new AnalysisService(offerRepository, aiClientService, analysisPersistenceService);
    }

    @Test
    void uploadedPdfResultIsPersistedWithoutRetainingTemporaryFiles() throws Exception {
        UUID offerId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        UUID analysisId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(offer.getCompanyId()).thenReturn(companyId);
        when(offer.getStatus()).thenReturn("PUBLISHED");
        when(offer.getTitle()).thenReturn("Stage développeur Java");
        when(offer.getDomain()).thenReturn("Java");
        when(offer.getDescription()).thenReturn("Développer une application avec Java.");
        when(aiClientService.predict(any(AiPredictRequest.class))).thenReturn(new AiPredictResponse(
            "Candidate test",
            "Stage développeur Java",
            "Grille Java",
            1,
            "StageFlow-AI-1.0",
            55,
            20,
            10,
            5,
            90,
            List.of("Java"),
            List.of("Spring"),
            25.0,
            List.of(new AiCriterionResponse("competences", "Java", 20.0, 20.0, List.of("Java"), "Compétence détectée."))
        ));
        when(analysisPersistenceService.startAnalysis(null, companyId, "Candidate test", "Stage développeur Java"))
            .thenReturn(analysisId);
        AiAnalysis savedAnalysis = mock(AiAnalysis.class);
        when(savedAnalysis.getId()).thenReturn(analysisId);
        when(savedAnalysis.getLatencyMs()).thenReturn(25);
        when(analysisPersistenceService.completeAnalysis(eq(analysisId), any(), any()))
            .thenReturn(savedAnalysis);
        MockMultipartFile cv = new MockMultipartFile(
            "cv", "candidate.pdf", "application/pdf", "%PDF-1.4 test".getBytes()
        );

        var result = service.analyzeUploadedCv(cv, offerId, companyId, "Candidate test");

        assertEquals("Candidate test", result.candidateName());
        assertEquals("Stage développeur Java", result.offerTitle());
        assertEquals(90, result.scoreTotal());
        assertEquals(1, result.details().size());
        var prediction = org.mockito.ArgumentCaptor.forClass(AiPredictRequest.class);
        verify(aiClientService).predict(prediction.capture());
        assertFalse(Files.exists(Path.of(prediction.getValue().cv_path())));
        assertFalse(Files.exists(Path.of(prediction.getValue().offer_path())));
        verify(analysisPersistenceService).startAnalysis(null, companyId, "Candidate test", "Stage développeur Java");
        verify(analysisPersistenceService).completeAnalysis(eq(analysisId), any(), any());
    }

    @Test
    void failedUploadedCvAnalysisIsPersistedAsFailed() throws Exception {
        UUID offerId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        UUID analysisId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(offer.getCompanyId()).thenReturn(companyId);
        when(offer.getStatus()).thenReturn("PUBLISHED");
        when(offer.getTitle()).thenReturn("Stage développeur Java");
        when(offer.getDomain()).thenReturn("Java");
        when(offer.getDescription()).thenReturn("Développer une application avec Java.");
        when(analysisPersistenceService.startAnalysis(null, companyId, "Candidate test", "Stage développeur Java"))
            .thenReturn(analysisId);
        when(aiClientService.predict(any(AiPredictRequest.class)))
            .thenThrow(new IllegalStateException("Service IA indisponible"));
        MockMultipartFile cv = new MockMultipartFile(
            "cv", "candidate.pdf", "application/pdf", "%PDF-1.4 test".getBytes()
        );

        assertThrows(IllegalStateException.class,
            () -> service.analyzeUploadedCv(cv, offerId, companyId, "Candidate test"));

        verify(analysisPersistenceService).failAnalysis(eq(analysisId), eq("Service IA indisponible"), any(Integer.class));
        verify(analysisPersistenceService, never()).completeAnalysis(eq(analysisId), any(), any());
    }

    @Test
    void uploadedCvMustHavePdfSignature() {
        UUID offerId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(offer.getCompanyId()).thenReturn(companyId);
        when(offer.getStatus()).thenReturn("PUBLISHED");
        MockMultipartFile cv = new MockMultipartFile(
            "cv", "not-really-a-pdf.pdf", "application/pdf", "not a PDF".getBytes()
        );

        assertThrows(IllegalArgumentException.class,
            () -> service.analyzeUploadedCv(cv, offerId, companyId, "Candidate test"));
        verify(aiClientService, never()).predict(any());
        verify(analysisPersistenceService, never()).startAnalysis(any(), any(), any(), any());
    }

    @Test
    void syntheticCvAnalysisUsesTheCompanyPublishedOffer() {
        UUID offerId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(offer.getCompanyId()).thenReturn(companyId);
        when(offer.getStatus()).thenReturn("PUBLISHED");
        when(offer.getTitle()).thenReturn("Stage développeur React");
        when(offer.getDomain()).thenReturn("Frontend");
        when(offer.getDescription()).thenReturn("Développer une interface React.");
        AiPredictResponse expected = new AiPredictResponse(
            "Yassine Ben Ali",
            "Stage développeur React",
            "Grille React",
            1,
            "Gemini",
            30,
            15,
            8,
            5,
            58,
            List.of("JavaScript"),
            List.of("React"),
            1200.0,
            List.of()
        );
        when(aiClientService.predictDemo(
            "cv-yassine-ben-ali",
            "Stage développeur React",
            "Stage développeur React\nFrontend\nDévelopper une interface React.",
            "offre_02_react.json"
        )).thenReturn(expected);

        var result = service.analyzeSyntheticCv("cv-yassine-ben-ali", offerId, companyId);

        assertEquals(expected, result);
        verify(aiClientService).predictDemo(
            "cv-yassine-ben-ali",
            "Stage développeur React",
            "Stage développeur React\nFrontend\nDévelopper une interface React.",
            "offre_02_react.json"
        );
        verify(analysisPersistenceService, never()).startAnalysis(any(), any(), any(), any());
    }

    @Test
    void syntheticCvAnalysisRejectsOffersOwnedByAnotherCompany() {
        UUID offerId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(offer.getCompanyId()).thenReturn(UUID.randomUUID());

        assertThrows(
            org.springframework.web.server.ResponseStatusException.class,
            () -> service.analyzeSyntheticCv("cv-yassine-ben-ali", offerId, companyId)
        );
        verify(aiClientService, never()).predictDemo(any(), any(), any(), any());
    }
}
