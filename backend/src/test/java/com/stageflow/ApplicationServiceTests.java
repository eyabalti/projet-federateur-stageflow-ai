package com.stageflow;

import com.stageflow.dto.ApplicationDecisionRequest;
import com.stageflow.dto.ApplicationResponse;
import com.stageflow.dto.CvReviewRequest;
import com.stageflow.entity.AiAnalysis;
import com.stageflow.entity.Application;
import com.stageflow.entity.Offer;
import com.stageflow.entity.User;
import com.stageflow.repository.AiAnalysisRepository;
import com.stageflow.repository.ApplicationRepository;
import com.stageflow.repository.CvDocumentRepository;
import com.stageflow.repository.OfferRepository;
import com.stageflow.repository.UserRepository;
import com.stageflow.service.ApplicationService;
import com.stageflow.service.AuditLogService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ApplicationServiceTests {
    private ApplicationRepository applicationRepository;
    private OfferRepository offerRepository;
    private UserRepository userRepository;
    private CvDocumentRepository cvDocumentRepository;
    private AiAnalysisRepository aiAnalysisRepository;
    private ApplicationService service;

    @BeforeEach
    void setUp() {
        applicationRepository = mock(ApplicationRepository.class);
        offerRepository = mock(OfferRepository.class);
        userRepository = mock(UserRepository.class);
        cvDocumentRepository = mock(CvDocumentRepository.class);
        aiAnalysisRepository = mock(AiAnalysisRepository.class);
        service = new ApplicationService(
            applicationRepository,
            offerRepository,
            userRepository,
            cvDocumentRepository,
            aiAnalysisRepository,
            mock(AuditLogService.class)
        );
    }

    @Test
    void applicationWithoutCvIsSavedAndMarkedAsMissing() {
        UUID offerId = UUID.randomUUID();
        UUID studentId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        User student = mock(User.class);
        when(offer.getStatus()).thenReturn("PUBLISHED");
        when(offer.getId()).thenReturn(offerId);
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(userRepository.findById(studentId)).thenReturn(Optional.of(student));
        when(student.getRole()).thenReturn("STUDENT");
        when(student.getId()).thenReturn(studentId);
        when(applicationRepository.findByOfferIdAndStudentId(offerId, studentId)).thenReturn(Optional.empty());
        when(applicationRepository.save(any(Application.class)))
            .thenAnswer(invocation -> invocation.getArgument(0));
        when(aiAnalysisRepository.findFirstByApplication_IdOrderByCreatedAtDesc(any()))
            .thenReturn(Optional.empty());

        ApplicationResponse response = service.create(offerId, studentId, null, null);

        assertNull(response.cvId);
        assertEquals("MISSING", response.cvReviewStatus);
        verify(cvDocumentRepository, never()).save(any());
        verify(applicationRepository).save(any(Application.class));
    }

    @Test
    void applicationRequiresPdfFile() {
        UUID offerId = UUID.randomUUID();
        UUID studentId = UUID.randomUUID();
        Offer offer = mock(Offer.class);
        User student = mock(User.class);
        when(offer.getStatus()).thenReturn("PUBLISHED");
        when(offerRepository.findById(offerId)).thenReturn(Optional.of(offer));
        when(userRepository.findById(studentId)).thenReturn(Optional.of(student));
        when(student.getRole()).thenReturn("STUDENT");
        when(applicationRepository.findByOfferIdAndStudentId(offerId, studentId)).thenReturn(Optional.empty());

        MockMultipartFile textFile = new MockMultipartFile(
            "cv", "resume.txt", "text/plain", "not a pdf".getBytes()
        );

        assertThrows(IllegalArgumentException.class, () -> service.create(offerId, studentId, null, textFile));
        verify(cvDocumentRepository, never()).save(any());
        verify(applicationRepository, never()).save(any());
    }

    @Test
    void inappropriateCvReviewRequiresReasonAndStoresManualDecision() {
        UUID applicationId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        UUID cvId = UUID.randomUUID();
        Application application = mock(Application.class);
        Offer offer = mock(Offer.class);
        User student = mock(User.class);
        when(applicationRepository.findById(applicationId)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);
        when(application.getId()).thenReturn(applicationId);
        when(application.getCvReviewStatus()).thenReturn("INAPPROPRIATE");
        when(application.getOffer()).thenReturn(offer);
        when(offer.getCompanyId()).thenReturn(companyId);
        when(offer.getId()).thenReturn(UUID.randomUUID());
        when(offer.getTitle()).thenReturn("Stage développeur Java");
        when(application.getStudent()).thenReturn(student);
        when(student.getId()).thenReturn(UUID.randomUUID());
        when(student.getFullName()).thenReturn("Yassine Ben Ali");
        when(student.getEmail()).thenReturn("yassine@example.test");
        when(application.getCvId()).thenReturn(cvId);
        when(cvDocumentRepository.findById(cvId)).thenReturn(Optional.empty());
        when(aiAnalysisRepository.findFirstByApplication_IdOrderByCreatedAtDesc(applicationId))
            .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.reviewCv(
            applicationId, new CvReviewRequest(companyId, "INAPPROPRIATE", " ")
        ));
        verify(applicationRepository, never()).save(application);

        service.reviewCv(applicationId, new CvReviewRequest(companyId, "INAPPROPRIATE", "Document illisible."));

        verify(application).setCvReviewStatus("INAPPROPRIATE");
        verify(application).setCvReviewMessage("Document illisible.");
        verify(applicationRepository).save(application);
    }

    @Test
    void rejectedDecisionRequiresAndPersistsReasonForStudent() {
        UUID applicationId = UUID.randomUUID();
        UUID companyId = UUID.randomUUID();
        Application application = mock(Application.class);
        Offer offer = mock(Offer.class);
        User student = mock(User.class);
        when(applicationRepository.findById(applicationId)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);
        when(application.getId()).thenReturn(applicationId);
        when(application.getStatus()).thenReturn("REJECTED");
        when(application.getOffer()).thenReturn(offer);
        when(offer.getCompanyId()).thenReturn(companyId);
        when(offer.getId()).thenReturn(UUID.randomUUID());
        when(offer.getTitle()).thenReturn("Stage développeur Java");
        when(application.getStudent()).thenReturn(student);
        when(student.getId()).thenReturn(UUID.randomUUID());
        when(student.getFullName()).thenReturn("Yassine Ben Ali");
        when(student.getEmail()).thenReturn("yassine@example.test");
        when(aiAnalysisRepository.findFirstByApplication_IdOrderByCreatedAtDesc(applicationId))
            .thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> service.decide(
            applicationId, new ApplicationDecisionRequest(companyId, "REJECTED", " ")
        ));
        verify(applicationRepository, never()).save(any());

        service.decide(applicationId, new ApplicationDecisionRequest(
            companyId, "REJECTED", "Compétence Spring Boot non mentionnée."
        ));

        verify(application).setStatus("REJECTED");
        verify(application).setDecisionMessage("Compétence Spring Boot non mentionnée.");
    }

    @Test
    void applicationResponseIncludesPersistedAnalysisCriteria() {
        UUID offerId = UUID.randomUUID();
        Application application = mock(Application.class);
        Offer offer = mock(Offer.class);
        User student = mock(User.class);
        AiAnalysis analysis = mock(AiAnalysis.class);
        when(applicationRepository.findByOfferId(offerId)).thenReturn(List.of(application));
        when(application.getId()).thenReturn(UUID.randomUUID());
        when(application.getOffer()).thenReturn(offer);
        when(offer.getId()).thenReturn(offerId);
        when(offer.getTitle()).thenReturn("Stage développeur Java");
        when(application.getStudent()).thenReturn(student);
        when(student.getId()).thenReturn(UUID.randomUUID());
        when(student.getFullName()).thenReturn("Yassine Ben Ali");
        when(student.getEmail()).thenReturn("yassine@example.test");
        when(aiAnalysisRepository.findFirstByApplication_IdOrderByCreatedAtDesc(application.getId()))
            .thenReturn(Optional.of(analysis));
        when(analysis.getStructuredOutput()).thenReturn(new ObjectMapper().readTree("""
            {
              "rubric_name": "Entreprise ABC - Java",
              "rubric_version": 1,
              "details": [{
                "category": "competences",
                "name": "Java",
                "maxPoints": 20.0,
                "awardedPoints": 20.0,
                "evidence": ["Java"],
                "explanation": "Compétence détectée."
              }]
            }
            """));

        List<ApplicationResponse> responses = service.forOffer(offerId);

        assertEquals(1, responses.get(0).analysisDetails.size());
        assertEquals("Java", responses.get(0).analysisDetails.get(0).name());
        assertEquals(20.0, responses.get(0).analysisDetails.get(0).awardedPoints());
        assertEquals(List.of("Java"), responses.get(0).analysisDetails.get(0).evidence());
        assertEquals("Entreprise ABC - Java", responses.get(0).analysisRubricName);
        assertEquals(1, responses.get(0).analysisRubricVersion);
    }
}
