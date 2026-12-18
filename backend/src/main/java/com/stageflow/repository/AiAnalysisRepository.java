package com.stageflow.repository;

import java.util.UUID;

import com.stageflow.entity.AiAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AiAnalysisRepository extends JpaRepository<AiAnalysis, UUID> {
    java.util.Optional<AiAnalysis> findFirstByApplication_IdOrderByCreatedAtDesc(UUID applicationId);

    @Query("""
        select analysis
        from AiAnalysis analysis
        left join analysis.application application
        left join application.offer offer
        where analysis.requestedBy = :companyId or offer.companyId = :companyId
        order by analysis.createdAt desc
        """)
    java.util.List<AiAnalysis> findAllVisibleToCompany(@Param("companyId") UUID companyId);

    @Query("""
        select analysis
        from AiAnalysis analysis
        left join analysis.application application
        left join application.offer offer
        where analysis.id = :analysisId
          and (analysis.requestedBy = :companyId or offer.companyId = :companyId)
        """)
    java.util.Optional<AiAnalysis> findVisibleById(
        @Param("analysisId") UUID analysisId,
        @Param("companyId") UUID companyId
    );
}
