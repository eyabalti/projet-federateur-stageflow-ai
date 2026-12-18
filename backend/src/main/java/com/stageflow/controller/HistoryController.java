package com.stageflow.controller;

import java.util.List;
import java.util.UUID;

import com.stageflow.dto.AnalysisHistoryResponse;
import com.stageflow.service.HistoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/analyses")
@Tag(name = "Historique IA", description = "Consultation des analyses enregistrées par une entreprise.")
public class HistoryController {

    private final HistoryService historyService;

    public HistoryController(HistoryService historyService) {
        this.historyService = historyService;
    }

    @GetMapping
    @Operation(summary = "Lister l’historique des analyses", description = "Retourne les analyses enregistrées pour une entreprise.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Historique des analyses", content = @Content(array = @ArraySchema(schema = @Schema(implementation = AnalysisHistoryResponse.class)))),
        @ApiResponse(responseCode = "422", description = "Identifiant entreprise manquant ou invalide")
    })
    public List<AnalysisHistoryResponse> getAll(@RequestParam UUID companyId) {
        return historyService.getAll(companyId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une analyse", description = "Retourne le résultat détaillé d’une analyse appartenant à l’entreprise.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Analyse trouvée", content = @Content(schema = @Schema(implementation = AnalysisHistoryResponse.class))),
        @ApiResponse(responseCode = "404", description = "Analyse introuvable"),
        @ApiResponse(responseCode = "422", description = "Identifiant entreprise invalide")
    })
    public AnalysisHistoryResponse getById(@PathVariable UUID id, @RequestParam UUID companyId) {
        return historyService.getById(id, companyId);
    }
}
