package com.stageflow.controller;

import java.util.List;
import java.util.UUID;

import com.stageflow.dto.OfferRequest;
import com.stageflow.dto.OfferResponse;
import com.stageflow.service.OfferService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PatchMapping;

@RestController
@RequestMapping("/api/v1/offers")
@Tag(name = "Offres de stage", description = "Création, consultation et gestion des offres de stage.")
public class OfferController {

    private final OfferService offerService;

    public OfferController(OfferService offerService) {
        this.offerService = offerService;
    }

    @GetMapping
    @Operation(summary = "Lister les offres", description = "Retourne les offres disponibles.")
    @ApiResponse(responseCode = "200", description = "Liste des offres", content = @Content(array = @ArraySchema(schema = @Schema(implementation = OfferResponse.class))))
    public List<OfferResponse> getAll() {
        return offerService.getAllOffers();
    }

    @GetMapping("/company/{companyId}")
    @Operation(summary = "Lister les offres d’une entreprise", description = "Retourne les offres associées à l’entreprise indiquée.")
    @ApiResponse(responseCode = "200", description = "Offres de l’entreprise", content = @Content(array = @ArraySchema(schema = @Schema(implementation = OfferResponse.class))))
    public List<OfferResponse> getByCompany(@PathVariable UUID companyId) {
        return offerService.getOffersByCompany(companyId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter une offre", description = "Retourne le détail d’une offre par son identifiant.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Offre trouvée", content = @Content(schema = @Schema(implementation = OfferResponse.class))),
        @ApiResponse(responseCode = "404", description = "Offre introuvable")
    })
    public OfferResponse getById(@PathVariable UUID id) {
        return offerService.getOfferById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Créer une offre", description = "Crée une offre en attente de validation administrative.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "Offre créée", content = @Content(schema = @Schema(implementation = OfferResponse.class))),
        @ApiResponse(responseCode = "422", description = "Données de l’offre invalides")
    })
    public OfferResponse create(@Valid @RequestBody OfferRequest request) {
        return offerService.createOffer(request);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier une offre", description = "Met à jour le contenu d’une offre existante.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Offre modifiée", content = @Content(schema = @Schema(implementation = OfferResponse.class))),
        @ApiResponse(responseCode = "404", description = "Offre introuvable"),
        @ApiResponse(responseCode = "422", description = "Données de l’offre invalides")
    })
    public OfferResponse update(@PathVariable UUID id, @Valid @RequestBody OfferRequest request) {
        return offerService.updateOffer(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer une offre", description = "Supprime l’offre indiquée.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Offre supprimée"),
        @ApiResponse(responseCode = "404", description = "Offre introuvable")
    })
    public void delete(@PathVariable UUID id) {
        offerService.deleteOffer(id);
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Modifier le statut d’une offre", description = "Publie, clôture ou change le statut d’une offre selon le rôle de l’acteur.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Statut modifié", content = @Content(schema = @Schema(implementation = OfferResponse.class))),
        @ApiResponse(responseCode = "404", description = "Offre ou acteur introuvable"),
        @ApiResponse(responseCode = "422", description = "Statut ou acteur invalide")
    })
    public OfferResponse setStatus(
        @PathVariable UUID id,
        @RequestParam String status,
        @RequestParam UUID actorId
    ) {
        return offerService.setStatus(id, status, actorId);
    }
}
