package com.stageflow.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import com.stageflow.dto.OfferRequest;
import com.stageflow.dto.OfferResponse;
import com.stageflow.entity.Offer;
import com.stageflow.exception.ResourceNotFoundException;
import com.stageflow.repository.OfferRepository;
import com.stageflow.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OfferService {
    private static final int SCORING_TOTAL = 100;
    private static final int SCORING_COMPETENCES = 60;
    private static final int SCORING_EXPERIENCES = 25;
    private static final int SCORING_PROJECTS = 10;
    private static final int SCORING_FORMATION = 5;

    private final OfferRepository offerRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;
    private final AuditLogService auditLogService;

    public OfferService(
        final OfferRepository offerRepository,
        final UserRepository userRepository,
        final ObjectMapper objectMapper,
        final AuditLogService auditLogService
    ) {
        this.offerRepository = offerRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
        this.auditLogService = auditLogService;
    }

    /** Gets all offers. @return all offer responses */
    public List<OfferResponse> getAllOffers() {
        return offerRepository.findAll().stream().map(this::toResponse).toList();
    }

    /**
     * Gets offers published by a company.
     *
     * @param companyId company identifier
     * @return company offers
     */
    public List<OfferResponse> getOffersByCompany(final UUID companyId) {
        return offerRepository.findByCompanyId(companyId).stream().map(this::toResponse).toList();
    }

    /**
     * Gets an offer by identifier.
     *
     * @param id offer identifier
     * @return offer response
     */
    public OfferResponse getOfferById(final UUID id) {
        return toResponse(findOffer(id));
    }

    @Transactional
    /**
     * Creates an offer.
     *
     * @param request offer details
     * @return created offer
     */
    public OfferResponse createOffer(final OfferRequest request) {
        if (request.companyId() == null) {
            throw new IllegalArgumentException("L’identifiant de l’entreprise est obligatoire.");
        }
        var company = userRepository.findById(request.companyId())
            .orElseThrow(() -> new ResourceNotFoundException("Entreprise introuvable."));
        if (!"COMPANY".equals(company.getRole())) {
            throw new IllegalArgumentException("Seul un compte entreprise peut publier une offre.");
        }
        Offer offer = new Offer();
        applyRequest(offer, request);
        offer.setCompanyId(request.companyId());
        offer.setStatus("PENDING_APPROVAL");
        ObjectNode grid = objectMapper.createObjectNode();
        grid.put("total", SCORING_TOTAL);
        grid.set("criteres", objectMapper.createObjectNode()
            .put("competences", SCORING_COMPETENCES)
            .put("experiences", SCORING_EXPERIENCES)
            .put("projets", SCORING_PROJECTS)
            .put("formation", SCORING_FORMATION));
        offer.setScoringGrid(grid);
        Offer saved = offerRepository.save(offer);
        auditLogService.record(request.companyId(), "CREATE_OFFER", "offer", saved.getId(),
            Map.of("title", saved.getTitle(), "status", saved.getStatus()));
        return toResponse(saved);
    }

    @Transactional
    /**
     * Updates an offer.
     *
     * @param id offer identifier
     * @param request updated offer details
     * @return updated offer
     */
    public OfferResponse updateOffer(final UUID id,
            final OfferRequest request) {
        Offer offer = findOffer(id);
        applyRequest(offer, request);
        Offer saved = offerRepository.save(offer);
        auditLogService.record(saved.getCompanyId(), "UPDATE_OFFER", "offer", saved.getId(),
            Map.of("title", saved.getTitle()));
        return toResponse(saved);
    }

    @Transactional
    /**
     * Deletes an offer.
     *
     * @param id offer identifier
     */
    public void deleteOffer(final UUID id) {
        Offer offer = findOffer(id);
        auditLogService.record(offer.getCompanyId(), "DELETE_OFFER", "offer", offer.getId(),
            Map.of("title", offer.getTitle()));
        offerRepository.delete(offer);
    }

    @Transactional
    /**
     * Updates an offer status.
     *
     * @param id offer identifier
     * @param status new status
     * @param actorId actor identifier
     * @return updated offer
     */
    public OfferResponse setStatus(final UUID id, final String status,
            final UUID actorId) {
        Offer offer = findOffer(id);
        var actor = userRepository.findById(actorId)
            .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        if ("COMPANY".equals(actor.getRole())) {
            if (!offer.getCompanyId().equals(actorId)
                || !List.of("PUBLISHED", "CLOSED").contains(status)
                || (!"PUBLISHED".equals(offer.getStatus()) && !"CLOSED".equals(offer.getStatus()))) {
                throw new IllegalArgumentException("Cette offre est en attente de validation par l’administrateur.");
            }
        } else if (!"ADMIN".equals(actor.getRole())) {
            throw new IllegalArgumentException("Seul un administrateur peut gérer l’approbation des offres.");
        }
        if (!List.of("PENDING_APPROVAL", "PUBLISHED", "CLOSED", "DRAFT", "REMOVED", "REJECTED").contains(status)) {
            throw new IllegalArgumentException("Statut d'offre invalide.");
        }
        offer.setStatus(status);
        Offer saved = offerRepository.save(offer);
        auditLogService.record(actorId, "UPDATE_OFFER_STATUS", "offer", saved.getId(),
            Map.of("status", saved.getStatus()));
        return toResponse(saved);
    }

    private Offer findOffer(UUID id) {
        return offerRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Offre introuvable : " + id));
    }

    private void applyRequest(Offer offer, OfferRequest request) {
        offer.setTitle(request.title());
        offer.setDescription(request.description());
        offer.setDomain(request.domain());
        offer.setLocation(request.location());
        offer.setDuration(request.duration());
    }

    private OfferResponse toResponse(Offer offer) {
        return new OfferResponse(
            offer.getId(), offer.getTitle(), offer.getDescription(),
            offer.getDomain(), offer.getLocation(), offer.getDuration(),
            offer.getStatus(), offer.getCompanyId(),
            userRepository.findById(offer.getCompanyId())
                .map(user -> user.getCompanyName() != null ? user.getCompanyName() : user.getFullName())
                .orElse("Entreprise"),
            offer.getCreatedAt()
        );
    }
}
