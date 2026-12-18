package com.stageflow.repository;

import java.util.UUID;

import com.stageflow.entity.Application;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationRepository extends JpaRepository<Application, UUID> {
    java.util.List<Application> findByOfferId(java.util.UUID offerId);
    java.util.List<Application> findByStudentId(java.util.UUID studentId);
    java.util.Optional<Application> findByOfferIdAndStudentId(java.util.UUID offerId, java.util.UUID studentId);
}
