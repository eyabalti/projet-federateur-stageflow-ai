package com.stageflow.repository;

import java.util.UUID;

import com.stageflow.entity.CvDocument;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CvDocumentRepository extends JpaRepository<CvDocument, UUID> {
}
