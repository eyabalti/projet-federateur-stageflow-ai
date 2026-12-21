package com.stageflow.repository;

import java.util.UUID;

import com.stageflow.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditLogRepository extends JpaRepository<AuditLog, UUID> {}
