package com.stageflow.repository;

import java.util.UUID;

import com.stageflow.entity.Offer;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OfferRepository extends JpaRepository<Offer, UUID> {
    java.util.List<Offer> findByCompanyId(UUID companyId);
}
