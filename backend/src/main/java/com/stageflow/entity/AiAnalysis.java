package com.stageflow.entity;

import java.time.OffsetDateTime;
import java.util.UUID;

import tools.jackson.databind.JsonNode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "ai_analyses")
public class AiAnalysis {

    @Id
    @UuidGenerator
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "application_id")
    private Application application;

    @Column(name = "requested_by")
    private UUID requestedBy;

    @Column(name = "model_version", nullable = false, length = 50)
    private String modelVersion;

    @Column(nullable = false, length = 20)
    private String status = "SUCCESS";

    @Column(name = "score_total")
    private Short scoreTotal;

    @Column(name = "score_skills")
    private Short scoreSkills;

    @Column(name = "score_experience")
    private Short scoreExperience;

    @Column(name = "score_projects")
    private Short scoreProjects;

    @Column(name = "score_education")
    private Short scoreEducation;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "structured_output", nullable = false, columnDefinition = "jsonb")
    private JsonNode structuredOutput;

    @Column(name = "latency_ms")
    private Integer latencyMs;

    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;

    @Column(name = "created_at", insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    public UUID getId() { return id; }
    public Application getApplication() { return application; }
    public void setApplication(Application application) { this.application = application; }
    public UUID getRequestedBy() { return requestedBy; }
    public void setRequestedBy(UUID requestedBy) { this.requestedBy = requestedBy; }
    public String getModelVersion() { return modelVersion; }
    public void setModelVersion(String modelVersion) { this.modelVersion = modelVersion; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Short getScoreTotal() { return scoreTotal; }
    public void setScoreTotal(Short scoreTotal) { this.scoreTotal = scoreTotal; }
    public Short getScoreSkills() { return scoreSkills; }
    public void setScoreSkills(Short scoreSkills) { this.scoreSkills = scoreSkills; }
    public Short getScoreExperience() { return scoreExperience; }
    public void setScoreExperience(Short scoreExperience) { this.scoreExperience = scoreExperience; }
    public Short getScoreProjects() { return scoreProjects; }
    public void setScoreProjects(Short scoreProjects) { this.scoreProjects = scoreProjects; }
    public Short getScoreEducation() { return scoreEducation; }
    public void setScoreEducation(Short scoreEducation) { this.scoreEducation = scoreEducation; }
    public JsonNode getStructuredOutput() { return structuredOutput; }
    public void setStructuredOutput(JsonNode structuredOutput) { this.structuredOutput = structuredOutput; }
    public Integer getLatencyMs() { return latencyMs; }
    public void setLatencyMs(Integer latencyMs) { this.latencyMs = latencyMs; }
    public String getErrorMessage() { return errorMessage; }
    public void setErrorMessage(String errorMessage) { this.errorMessage = errorMessage; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
