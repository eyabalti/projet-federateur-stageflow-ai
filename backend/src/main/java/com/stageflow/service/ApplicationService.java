package com.stageflow.service;

import com.stageflow.dto.ApplicationDecisionRequest;
import com.stageflow.dto.AnalysisCriterionResponse;
import com.stageflow.dto.ApplicationResponse;
import com.stageflow.entity.Application;
import com.stageflow.entity.CvDocument;
import com.stageflow.entity.Offer;
import com.stageflow.entity.User;
import com.stageflow.exception.ResourceNotFoundException;
import com.stageflow.repository.AiAnalysisRepository;
import com.stageflow.repository.ApplicationRepository;
import com.stageflow.repository.CvDocumentRepository;
import com.stageflow.repository.OfferRepository;
import com.stageflow.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ApplicationService {
    private static final long MAX_CV_SIZE = 10 * 1024 * 1024;
    private static final String PDF_MIME_TYPE = "application/pdf";

    private final ApplicationRepository applicationRepository;
    private final OfferRepository offerRepository;
    private final UserRepository userRepository;
    private final CvDocumentRepository cvDocumentRepository;
    private final AiAnalysisRepository aiAnalysisRepository;
    private final AuditLogService auditLogService;

    public ApplicationService(
        ApplicationRepository applicationRepository,
        OfferRepository offerRepository,
        UserRepository userRepository,
        CvDocumentRepository cvDocumentRepository,
        AiAnalysisRepository aiAnalysisRepository,
        AuditLogService auditLogService
    ) {
        this.applicationRepository = applicationRepository;
        this.offerRepository = offerRepository;
        this.userRepository = userRepository;
        this.cvDocumentRepository = cvDocumentRepository;
        this.aiAnalysisRepository = aiAnalysisRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional
    public ApplicationResponse create(UUID offerId, UUID studentId, String coverLetter, MultipartFile cv) {
        Offer offer = offerRepository.findById(offerId)
            .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable."));
        if (!"PUBLISHED".equals(offer.getStatus())) {
            throw new IllegalArgumentException("Cette offre n’est pas encore ouverte aux candidatures.");
        }
        User student = userRepository.findById(studentId)
            .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        if (!"STUDENT".equals(student.getRole())) {
            throw new IllegalArgumentException("Seul un compte étudiant peut postuler.");
        }
        if (applicationRepository.findByOfferIdAndStudentId(offerId, studentId).isPresent()) {
            throw new IllegalArgumentException("Vous avez déjà postulé à cette offre.");
        }

        CvDocument cvDocument = null;
        Path storedFile = null;
        try {
            if (cv != null && !cv.isEmpty()) {
                validateCv(cv);
                byte[] content = cv.getBytes();
                if (content.length < 5 || content[0] != '%' || content[1] != 'P'
                    || content[2] != 'D' || content[3] != 'F' || content[4] != '-') {
                    throw new IllegalArgumentException("Le fichier sélectionné n’est pas un PDF valide.");
                }

                String originalName = safeFileName(cv.getOriginalFilename());
                Path storageDirectory = storageDirectory();
                storedFile = storageDirectory.resolve(UUID.randomUUID() + ".pdf");
                Files.createDirectories(storageDirectory);
                Files.write(storedFile, content);

                cvDocument = new CvDocument();
                cvDocument.setStudentId(studentId);
                cvDocument.setFilePath(filePathForStoredFile(storedFile));
                cvDocument.setFileName(originalName);
                cvDocument.setFileSizeBytes(content.length);
                cvDocument.setMimeType(PDF_MIME_TYPE);
                cvDocument = cvDocumentRepository.save(cvDocument);
            }

            Application application = new Application();
            application.setOffer(offer);
            application.setStudent(student);
            application.setCvId(cvDocument == null ? null : cvDocument.getId());
            application.setStatus("SUBMITTED");
            application.setCvReviewStatus(cvDocument == null ? "MISSING" : "PENDING_REVIEW");
            application.setCoverLetter(coverLetter);
            Application saved = applicationRepository.save(application);
            auditLogService.record(studentId, "APPLY", "application", saved.getId(), Map.of(
                "offer_id", offerId.toString(),
                "cv_status", saved.getCvReviewStatus()
            ));
            return toResponse(saved);
        } catch (IOException exception) {
            if (storedFile != null) deleteStoredFile(storedFile, exception);
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Le CV n’a pas pu être enregistré.", exception);
        } catch (RuntimeException exception) {
            if (storedFile != null) deleteStoredFile(storedFile, exception);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> forStudent(UUID studentId) {
        return applicationRepository.findByStudentId(studentId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> forOffer(UUID offerId) {
        return applicationRepository.findByOfferId(offerId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public ApplicationResponse decide(UUID applicationId, ApplicationDecisionRequest request) {
        Application application = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable."));
        if (!application.getOffer().getCompanyId().equals(request.companyId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette candidature ne concerne pas votre entreprise.");
        }
        if ("REJECTED".equals(request.status()) && (request.message() == null || request.message().isBlank())) {
            throw new IllegalArgumentException("Indiquez un motif de refus à transmettre au candidat.");
        }

        application.setStatus(request.status());
        application.setDecisionMessage(request.message() == null || request.message().isBlank()
            ? defaultDecisionMessage(request.status())
            : request.message().trim());
        Application saved = applicationRepository.save(application);
        auditLogService.record(request.companyId(), "APPLICATION_DECISION", "application", saved.getId(),
            Map.of("status", saved.getStatus()));
        return toResponse(saved);
    }

    @Transactional
    public ApplicationResponse reviewCv(UUID applicationId, com.stageflow.dto.CvReviewRequest request) {
        Application application = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable."));
        if (!application.getOffer().getCompanyId().equals(request.companyId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette candidature ne concerne pas votre entreprise.");
        }
        if (application.getCvId() == null) {
            throw new IllegalArgumentException("Aucun CV n’est associé à cette candidature.");
        }
        if ("INAPPROPRIATE".equals(request.status())
            && (request.message() == null || request.message().isBlank())) {
            throw new IllegalArgumentException("Indiquez pourquoi le contenu du CV est inapproprié.");
        }

        application.setCvReviewStatus(request.status());
        application.setCvReviewMessage(request.message() == null || request.message().isBlank()
            ? null
            : request.message().trim());
        Application saved = applicationRepository.save(application);
        auditLogService.record(request.companyId(), "CV_REVIEW", "application", saved.getId(),
            Map.of("cv_review_status", saved.getCvReviewStatus()));
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public CvPdf getCvPdf(UUID applicationId) {
        Application application = applicationRepository.findById(applicationId)
            .orElseThrow(() -> new ResourceNotFoundException("Candidature introuvable."));
        if (application.getCvId() == null) {
            throw new ResourceNotFoundException("Aucun CV n’est associé à cette candidature.");
        }
        CvDocument document = cvDocumentRepository.findById(application.getCvId())
            .orElseThrow(() -> new ResourceNotFoundException("CV introuvable."));
        Path root = projectRoot();
        Path file = root.resolve(document.getFilePath()).normalize();
        if (!file.startsWith(root) || !Files.isRegularFile(file)) {
            throw new ResourceNotFoundException("Le fichier CV est introuvable.");
        }
        try {
            return new CvPdf(document.getFileName(), Files.readAllBytes(file));
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Le fichier CV n’a pas pu être lu.", exception);
        }
    }

    private ApplicationResponse toResponse(Application application) {
        ApplicationResponse response = new ApplicationResponse();
        response.id = application.getId();
        response.offerId = application.getOffer().getId();
        response.offerTitle = application.getOffer().getTitle();
        response.studentId = application.getStudent().getId();
        response.studentName = application.getStudent().getFullName();
        response.studentEmail = application.getStudent().getEmail();
        response.university = application.getStudent().getUniversity();
        response.studyLevel = application.getStudent().getStudyLevel();
        response.status = application.getStatus();
        response.coverLetter = application.getCoverLetter();
        response.decisionMessage = application.getDecisionMessage();
        response.createdAt = application.getCreatedAt();
        response.updatedAt = application.getUpdatedAt();
        response.cvId = application.getCvId();
        response.cvDownloadPath = application.getCvId() == null
            ? null
            : "/api/v1/applications/" + application.getId() + "/cv";
        response.cvReviewStatus = application.getCvReviewStatus() == null
            ? application.getCvId() == null ? "MISSING" : "PENDING_REVIEW"
            : application.getCvReviewStatus();
        response.cvReviewMessage = application.getCvReviewMessage();
        if (application.getCvId() != null) {
            cvDocumentRepository.findById(application.getCvId()).ifPresent(cv -> response.cvFileName = cv.getFileName());
        }
        aiAnalysisRepository.findFirstByApplication_IdOrderByCreatedAtDesc(application.getId()).ifPresent(analysis -> {
            response.aiScore = analysis.getScoreTotal() == null ? null : analysis.getScoreTotal().intValue();
            response.aiScoreSkills = analysis.getScoreSkills() == null ? null : analysis.getScoreSkills().intValue();
            response.aiScoreExperience = analysis.getScoreExperience() == null ? null : analysis.getScoreExperience().intValue();
            response.aiScoreProjects = analysis.getScoreProjects() == null ? null : analysis.getScoreProjects().intValue();
            response.aiScoreEducation = analysis.getScoreEducation() == null ? null : analysis.getScoreEducation().intValue();
            JsonNode output = analysis.getStructuredOutput();
            response.analysisRubricName = output.path("rubric_name").asText(null);
            JsonNode rubricVersion = output.path("rubric_version");
            response.analysisRubricVersion = rubricVersion.isNumber() ? rubricVersion.asInt() : null;
            response.commonSkills = jsonStrings(output.path("competences_communes"));
            response.missingSkills = jsonStrings(output.path("competences_manquantes"));
            response.analysisDetails = analysisDetails(output.path("details"));
        });
        return response;
    }

    private List<AnalysisCriterionResponse> analysisDetails(JsonNode values) {
        if (!values.isArray()) return List.of();
        return java.util.stream.StreamSupport.stream(values.spliterator(), false)
            .map(value -> new AnalysisCriterionResponse(
                value.path("category").asText(),
                value.path("name").asText(),
                value.path("maxPoints").asDouble(),
                value.path("awardedPoints").asDouble(),
                jsonStrings(value.path("evidence")),
                value.path("explanation").asText()
            ))
            .toList();
    }

    private List<String> jsonStrings(JsonNode values) {
        if (!values.isArray()) return List.of();
        return java.util.stream.StreamSupport.stream(values.spliterator(), false)
            .map(JsonNode::asText)
            .toList();
    }

    private void validateCv(MultipartFile cv) {
        if (cv.getSize() > MAX_CV_SIZE) {
            throw new IllegalArgumentException("Le CV ne doit pas dépasser 10 Mo.");
        }
        if (!safeFileName(cv.getOriginalFilename()).toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Le CV doit être un fichier PDF.");
        }
    }

    private String safeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) return "cv.pdf";
        String leafName = fileName.replace('\\', '/');
        leafName = leafName.substring(leafName.lastIndexOf('/') + 1);
        return leafName.length() > 255 ? leafName.substring(leafName.length() - 255) : leafName;
    }

    private String defaultDecisionMessage(String status) {
        return switch (status) {
            case "SHORTLISTED" -> "Votre candidature a été présélectionnée. L’entreprise vous contactera pour la suite.";
            case "ACCEPTED" -> "Votre candidature a été acceptée. L’entreprise vous contactera pour les prochaines étapes.";
            case "UNDER_REVIEW" -> "Votre candidature est en cours d’étude par l’entreprise.";
            default -> "";
        };
    }

    private Path storageDirectory() {
        Path dockerStorage = Path.of("/data/uploads/cv");
        if (Files.isDirectory(dockerStorage.getParent())) {
            return dockerStorage;
        }
        return projectRoot().resolve("data/uploads/cv").normalize();
    }

    private String filePathForStoredFile(Path storedFile) {
        if (storedFile.startsWith("/data/uploads")) {
            return storedFile.toAbsolutePath().normalize().toString().replace('\\', '/');
        }
        return projectRoot().relativize(storedFile).toString().replace('\\', '/');
    }

    private Path projectRoot() {
        Path workingDirectory = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        return Files.isDirectory(workingDirectory.resolve("data"))
            ? workingDirectory
            : workingDirectory.resolve("..").normalize();
    }

    private void deleteStoredFile(Path file, Throwable originalException) {
        try {
            Files.deleteIfExists(file);
        } catch (IOException cleanupException) {
            originalException.addSuppressed(cleanupException);
        }
    }

    public record CvPdf(String fileName, byte[] content) {}
}
