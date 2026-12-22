package com.stageflow.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import com.stageflow.dto.AiPredictRequest;
import com.stageflow.dto.AiPredictResponse;
import com.stageflow.dto.AnalysisCriterionResponse;
import com.stageflow.dto.AnalyzeRequest;
import com.stageflow.dto.AnalyzeResponse;
import com.stageflow.exception.ResourceNotFoundException;
import com.stageflow.repository.OfferRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AnalysisService {

    private final OfferRepository offerRepository;
    private final AiClientService aiClientService;
    private final AnalysisPersistenceService analysisPersistenceService;

    public AnalysisService(
        OfferRepository offerRepository,
        AiClientService aiClientService,
        AnalysisPersistenceService analysisPersistenceService
    ) {
        this.offerRepository = offerRepository;
        this.aiClientService = aiClientService;
        this.analysisPersistenceService = analysisPersistenceService;
    }

    public AnalyzeResponse analyze(AnalyzeRequest request) {
        var context = analysisPersistenceService.loadApplicationContext(
            request.applicationId(), request.requestedBy());
        UUID analysisId = analysisPersistenceService.startAnalysis(
            context.applicationId(), context.requestedBy(), context.candidateName(), context.offerTitle());
        Path projectRoot = resolveProjectRoot();
        String cvPath = context.absoluteCvPath(projectRoot);
        Path offerPath = null;
        long startedAt = System.nanoTime();
        try {
            Path offerDirectory = temporaryDataDirectory(projectRoot);
            Files.createDirectories(offerDirectory);
            offerPath = Files.createTempFile(offerDirectory, "offer-analysis-", ".txt");
            Files.writeString(offerPath, String.join("\n",
                context.offerTitle(),
                context.domain() == null ? "" : context.domain(),
                context.description() == null ? "" : context.description()));
            AiPredictResponse prediction = aiClientService.predict(new AiPredictRequest(
                context.candidateName(),
                context.offerTitle(),
                cvPath,
                offerPath.toString(),
                rubricPathFor(context.offerTitle(), context.domain())
            ));
            var details = prediction.details().stream()
                .map(detail -> new AnalysisCriterionResponse(
                    detail.category(),
                    detail.name(),
                    detail.maxPoints(),
                    detail.awardedPoints(),
                    detail.evidence(),
                    detail.explanation()
                ))
                .toList();
            var saved = analysisPersistenceService.completeAnalysis(analysisId, prediction, details);
            return new AnalyzeResponse(
                saved.getId(), context.candidateName(), context.offerTitle(), prediction.rubricName(),
                prediction.rubricVersion(), prediction.scoreTotal(), prediction.scoreCompetences(),
                prediction.scoreExperiences(), prediction.scoreProjects(), prediction.scoreEducation(),
                details, prediction.commonSkills(), prediction.missingSkills(), prediction.modelVersion(),
                saved.getLatencyMs()
            );
        } catch (IOException exception) {
            analysisPersistenceService.failAnalysis(analysisId,
                "Les documents nécessaires à l’analyse ne sont pas accessibles.", elapsedMs(startedAt));
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Les documents nécessaires à l’analyse ne sont pas accessibles.", exception);
        } catch (RuntimeException exception) {
            analysisPersistenceService.failAnalysis(analysisId, safeMessage(exception), elapsedMs(startedAt));
            throw exception;
        } finally {
            if (offerPath != null) {
                try {
                    Files.deleteIfExists(offerPath);
                } catch (IOException exception) {
                    throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Le fichier temporaire de l’offre n’a pas pu être supprimé.", exception);
                }
            }
        }

    }

    public AnalyzeResponse analyzeUploadedCv(
        MultipartFile cv,
        UUID offerId,
        UUID requestedBy,
        String candidateName
    ) {
        if (cv == null || cv.isEmpty()) {
            throw new IllegalArgumentException("Joignez un CV au format PDF.");
        }
        if (cv.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException("Le CV ne doit pas dépasser 10 Mo.");
        }
        String fileName = cv.getOriginalFilename();
        if (fileName == null || !fileName.toLowerCase().endsWith(".pdf")) {
            throw new IllegalArgumentException("Le CV doit être un fichier PDF.");
        }
        if (candidateName == null || candidateName.isBlank() || candidateName.length() > 150) {
            throw new IllegalArgumentException("Le nom du candidat doit contenir entre 1 et 150 caractères.");
        }

        var offer = offerRepository.findById(offerId)
            .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable."));
        if (!offer.getCompanyId().equals(requestedBy)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette offre ne concerne pas votre entreprise.");
        }
        if (!"PUBLISHED".equals(offer.getStatus())) {
            throw new IllegalArgumentException("Choisissez une offre publiée pour analyser ce CV.");
        }

        Path projectRoot = resolveProjectRoot();
        Path cvPath = null;
        Path offerPath = null;
        UUID analysisId = null;
        long startedAt = System.nanoTime();
        try {
            byte[] content = cv.getBytes();
            if (content.length < 5 || content[0] != '%' || content[1] != 'P'
                || content[2] != 'D' || content[3] != 'F' || content[4] != '-') {
                throw new IllegalArgumentException("Le fichier sélectionné n’est pas un PDF valide.");
            }
            Path temporaryDirectory = temporaryCvDirectory(projectRoot);
            Files.createDirectories(temporaryDirectory);
            cvPath = Files.createTempFile(temporaryDirectory, "laboratory-", ".pdf");
            Files.write(cvPath, content);
            Path offerDirectory = temporaryDataDirectory(projectRoot);
            Files.createDirectories(offerDirectory);
            offerPath = Files.createTempFile(offerDirectory, "offer-analysis-", ".txt");
            Files.writeString(offerPath, String.join("\n",
                offer.getTitle(),
                offer.getDomain() == null ? "" : offer.getDomain(),
                offer.getDescription() == null ? "" : offer.getDescription()));

            analysisId = analysisPersistenceService.startAnalysis(
                null, requestedBy, candidateName.trim(), offer.getTitle());
            AiPredictResponse prediction = aiClientService.predict(new AiPredictRequest(
                candidateName.trim(),
                offer.getTitle(),
                cvPath.toString(),
                offerPath.toString(),
                rubricPathFor(offer.getTitle(), offer.getDomain())
            ));
            var details = prediction.details().stream()
                .map(detail -> new AnalysisCriterionResponse(
                    detail.category(),
                    detail.name(),
                    detail.maxPoints(),
                    detail.awardedPoints(),
                    detail.evidence(),
                    detail.explanation()
                ))
                .toList();
            var saved = analysisPersistenceService.completeAnalysis(analysisId, prediction, details);
            return new AnalyzeResponse(
                saved.getId(),
                candidateName.trim(),
                offer.getTitle(),
                prediction.rubricName(),
                prediction.rubricVersion(),
                prediction.scoreTotal(),
                prediction.scoreCompetences(),
                prediction.scoreExperiences(),
                prediction.scoreProjects(),
                prediction.scoreEducation(),
                details,
                prediction.commonSkills(),
                prediction.missingSkills(),
                prediction.modelVersion(),
                (int) Math.round(prediction.latencyMs())
            );
        } catch (IOException exception) {
            if (analysisId != null) {
                analysisPersistenceService.failAnalysis(analysisId,
                    "Le CV ou l’offre temporaire n’a pas pu être lu.", elapsedMs(startedAt));
            }
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Le CV ou l’offre temporaire n’a pas pu être lu.", exception);
        } catch (RuntimeException exception) {
            if (analysisId != null) {
                analysisPersistenceService.failAnalysis(analysisId, safeMessage(exception), elapsedMs(startedAt));
            }
            throw exception;
        } finally {
            deleteTemporaryFile(cvPath);
            deleteTemporaryFile(offerPath);
        }
    }

    public AiPredictResponse analyzeSyntheticCv(String cvId, UUID offerId, UUID requestedBy) {
        var offer = offerRepository.findById(offerId)
            .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable."));
        if (!offer.getCompanyId().equals(requestedBy)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette offre ne concerne pas votre entreprise.");
        }
        if (!"PUBLISHED".equals(offer.getStatus())) {
            throw new IllegalArgumentException("Choisissez une offre publiée pour analyser ce CV fictif.");
        }
        String offerText = String.join("\n",
            offer.getTitle(),
            offer.getDomain() == null ? "" : offer.getDomain(),
            offer.getDescription() == null ? "" : offer.getDescription());
        String rubricName = Path.of(rubricPathFor(offer.getTitle(), offer.getDomain()))
            .getFileName()
            .toString();
        return aiClientService.predictDemo(cvId, offer.getTitle(), offerText, rubricName);
    }

    private void deleteTemporaryFile(Path file) {
        if (file == null) return;
        try {
            Files.deleteIfExists(file);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Un fichier temporaire d’analyse n’a pas pu être supprimé.", exception);
        }
    }

    private Path temporaryDataDirectory(Path projectRoot) {
        Path dockerData = Path.of("/data/uploads");
        return Files.isDirectory(dockerData)
            ? dockerData
            : projectRoot.resolve("data").normalize();
    }

    private Path temporaryCvDirectory(Path projectRoot) {
        Path dockerStorage = Path.of("/data/uploads/cv");
        return Files.isDirectory(dockerStorage.getParent())
            ? dockerStorage
            : projectRoot.resolve("data/uploads/cv").normalize();
    }

    private Path resolveProjectRoot() {
        Path workingDirectory = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        if (workingDirectory.resolve("data").toFile().isDirectory()) {
            return workingDirectory;
        }
        return workingDirectory.resolve("..").normalize();
    }

    private String rubricPathFor(String title, String domain) {
        String context = (title + " " + (domain == null ? "" : domain)).toLowerCase();
        Path dockerRubricDirectory = Path.of("/data/rubrics");
        Path rubricDirectory = Files.isDirectory(dockerRubricDirectory)
            ? dockerRubricDirectory
            : resolveProjectRoot().resolve("data/rubrics").normalize();
        if (context.contains("react") || context.contains("front") || context.contains("javascript")) {
            return rubricDirectory.resolve("offre_02_react.json").toString();
        }
        if (context.contains("data") || context.contains("python") || context.contains("science")) {
            return rubricDirectory.resolve("offre_03_data.json").toString();
        }
        return rubricDirectory.resolve("offre_01_java.json").toString();
    }

    private int elapsedMs(long startedAt) {
        return (int) Math.min(Integer.MAX_VALUE, (System.nanoTime() - startedAt) / 1_000_000L);
    }

    private String safeMessage(RuntimeException exception) {
        String message = exception.getMessage();
        return message == null || message.isBlank() ? exception.getClass().getSimpleName() : message;
    }
}
