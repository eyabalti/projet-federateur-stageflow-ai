package com.stageflow.controller;

import com.stageflow.dto.AnalyzeRequest;
import com.stageflow.dto.AnalyzeResponse;
import com.stageflow.dto.AiPredictResponse;
import com.stageflow.service.AnalysisService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.MediaType;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Analyse IA", description = "Analyse des CV par rapport aux offres et persistance des résultats.")
public class AnalysisController {

    private final AnalysisService analysisService;

    public AnalysisController(AnalysisService analysisService) {
        this.analysisService = analysisService;
    }

    @PostMapping("/analyze")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Analyser une candidature", description = "Appelle le micro-service IA, persiste le résultat et renvoie le score et les critères.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Analyse effectuée et enregistrée", content = @Content(schema = @Schema(implementation = AnalyzeResponse.class))),
        @ApiResponse(responseCode = "404", description = "Candidature ou CV introuvable"),
        @ApiResponse(responseCode = "422", description = "Identifiants ou données invalides"),
        @ApiResponse(responseCode = "500", description = "Erreur interne"),
        @ApiResponse(responseCode = "502", description = "Micro-service IA indisponible"),
        @ApiResponse(responseCode = "504", description = "Délai d’attente du micro-service IA dépassé")
    })
    public AnalyzeResponse analyze(@Valid @RequestBody AnalyzeRequest request) {
        return analysisService.analyze(request);
    }

    @PostMapping(value = "/analyze/cv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Analyser un CV importé", description = "Analyse un PDF temporaire par rapport à une offre publiée, puis supprime le fichier temporaire.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Analyse effectuée et enregistrée", content = @Content(schema = @Schema(implementation = AnalyzeResponse.class))),
        @ApiResponse(responseCode = "404", description = "Offre introuvable"),
        @ApiResponse(responseCode = "422", description = "PDF ou paramètres invalides"),
        @ApiResponse(responseCode = "502", description = "Micro-service IA indisponible"),
        @ApiResponse(responseCode = "504", description = "Délai d’attente du micro-service IA dépassé")
    })
    public AnalyzeResponse analyzeUploadedCv(
        @RequestParam("cv") MultipartFile cv,
        @RequestParam("offerId") UUID offerId,
        @RequestParam("requestedBy") UUID requestedBy
    ) {
        return analysisService.analyzeUploadedCv(cv, offerId, requestedBy, "CV importé");
    }

    @PostMapping("/analyze/demo")
    @Operation(
        summary = "Analyser un CV fictif avec une offre publiée",
        description = "Compare un CV préchargé fictif à une offre publiée appartenant à l’entreprise."
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Analyse de démonstration effectuée", content = @Content(schema = @Schema(implementation = AiPredictResponse.class))),
        @ApiResponse(responseCode = "400", description = "CV fictif inconnu ou offre non publiée"),
        @ApiResponse(responseCode = "403", description = "L’offre n’appartient pas à cette entreprise"),
        @ApiResponse(responseCode = "404", description = "Offre introuvable"),
        @ApiResponse(responseCode = "502", description = "Micro-service IA indisponible"),
        @ApiResponse(responseCode = "504", description = "Délai d’attente du micro-service IA dépassé")
    })
    public AiPredictResponse analyzeSyntheticCv(
        @RequestParam("cvId") String cvId,
        @RequestParam("offerId") UUID offerId,
        @RequestParam("requestedBy") UUID requestedBy
    ) {
        return analysisService.analyzeSyntheticCv(cvId, offerId, requestedBy);
    }
}
