package com.stageflow.service;

import java.util.Map;
import java.util.UUID;

import com.stageflow.entity.AuditLog;
import com.stageflow.repository.AuditLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
public class AuditLogService {
    private final AuditLogRepository repository;
    private final ObjectMapper objectMapper;

    public AuditLogService(AuditLogRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void record(UUID userId, String actionType, String entityType, UUID entityId, Map<String, ?> details) {
        AuditLog log = new AuditLog();
        log.setUserId(userId);
        log.setActionType(actionType);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setDetails(objectMapper.valueToTree(details));
        repository.save(log);
    }
}
