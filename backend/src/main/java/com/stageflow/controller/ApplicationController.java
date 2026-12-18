package com.stageflow.controller;

import com.stageflow.dto.ApplicationDecisionRequest;
import com.stageflow.dto.ApplicationResponse;
import com.stageflow.dto.CvReviewRequest;
import com.stageflow.service.ApplicationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/applications")
@Tag(name = "Candidatures", description = "Création de candidatures, consultation des CV et suivi des décisions.")
public class ApplicationController {
    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Déposer une candidature", description = "Crée une candidature avec un CV PDF facultatif et une lettre de motivation.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Candidature créée", content = @Content(schema = @Schema(implementation = ApplicationResponse.class))),
        @ApiResponse(responseCode = "404", description = "Offre ou étudiant introuvable"),
        @ApiResponse(responseCode = "422", description = "Fichier ou données de candidature invalides")
    })
    public ApplicationResponse create(
        @RequestParam("offerId") UUID offerId,
        @RequestParam("studentId") UUID studentId,
        @RequestParam(value = "coverLetter", required = false) String coverLetter,
        @RequestParam(value = "cv", required = false) MultipartFile cv
    ) {
        return applicationService.create(offerId, studentId, coverLetter, cv);
    }

    @GetMapping("/student/{studentId}")
    @Operation(summary = "Consulter les candidatures d’un étudiant", description = "Retourne les candidatures et les décisions associées à l’étudiant.")
    @ApiResponse(responseCode = "200", description = "Candidatures de l’étudiant", content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApplicationResponse.class))))
    public List<ApplicationResponse> forStudent(@PathVariable UUID studentId) {
        return applicationService.forStudent(studentId);
    }

    @GetMapping("/offer/{offerId}")
    @Operation(summary = "Consulter les candidatures d’une offre", description = "Retourne les candidatures reçues pour une offre.")
    @ApiResponse(responseCode = "200", description = "Candidatures de l’offre", content = @Content(array = @ArraySchema(schema = @Schema(implementation = ApplicationResponse.class))))
    public List<ApplicationResponse> forOffer(@PathVariable UUID offerId) {
        return applicationService.forOffer(offerId);
    }

    @PatchMapping("/{applicationId}/decision")
    @Operation(summary = "Décider d’une candidature", description = "Enregistre le statut de décision et le message destiné à l’étudiant.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Décision enregistrée", content = @Content(schema = @Schema(implementation = ApplicationResponse.class))),
        @ApiResponse(responseCode = "404", description = "Candidature introuvable"),
        @ApiResponse(responseCode = "422", description = "Décision invalide ou motif de refus manquant")
    })
    public ApplicationResponse decide(
        @PathVariable UUID applicationId,
        @Valid @RequestBody ApplicationDecisionRequest request
    ) {
        return applicationService.decide(applicationId, request);
    }

    @PatchMapping("/{applicationId}/cv-review")
    @Operation(summary = "Évaluer le CV d’une candidature", description = "Enregistre si le CV est approprié et, si nécessaire, le motif.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Évaluation enregistrée", content = @Content(schema = @Schema(implementation = ApplicationResponse.class))),
        @ApiResponse(responseCode = "404", description = "Candidature introuvable"),
        @ApiResponse(responseCode = "422", description = "Évaluation invalide ou CV absent")
    })
    public ApplicationResponse reviewCv(
        @PathVariable UUID applicationId,
        @Valid @RequestBody CvReviewRequest request
    ) {
        return applicationService.reviewCv(applicationId, request);
    }

    @GetMapping(value = "/{applicationId}/cv", produces = MediaType.APPLICATION_PDF_VALUE)
    @Operation(summary = "Télécharger le CV d’une candidature", description = "Retourne le document PDF associé à la candidature.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Fichier PDF", content = @Content(mediaType = MediaType.APPLICATION_PDF_VALUE, schema = @Schema(type = "string", format = "binary"))),
        @ApiResponse(responseCode = "404", description = "CV ou candidature introuvable")
    })
    public ResponseEntity<byte[]> getCv(@PathVariable UUID applicationId) {
        ApplicationService.CvPdf cv = applicationService.getCvPdf(applicationId);
        ContentDisposition disposition = ContentDisposition.inline()
            .filename(cv.fileName(), StandardCharsets.UTF_8)
            .build();
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .contentType(MediaType.APPLICATION_PDF)
            .body(cv.content());
    }
}
